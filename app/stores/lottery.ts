import { defineStore } from 'pinia';
import type { StageRelease } from './stageQueue';
import type { LotteryDrawPayload, LotteryParticipantsPayload } from '#shared/events';
import {
  LOTTERY_DRAW_MS,
  LOTTERY_FINALE_MS,
  LOTTERY_GAP_MS,
  LOTTERY_INTRO_MS,
  LOTTERY_PARTICIPANTS_SHOW_MS,
  lotteryReelMs,
} from '#shared/lottery';

// intro — заставка и пустые барабаны; draw — барабаны крутятся и встают; finale — список победителей
export type LotteryPhase = 'intro' | 'draw' | 'finale';

export type ActiveLottery =
  | { id: number; kind: 'draw'; payload: LotteryDrawPayload }
  | { id: number; kind: 'participants'; payload: LotteryParticipantsPayload };

// Сколько прогонов помнит лог измерений (его читает эмулятор: «тайминг держится»)
const LOG_MAX = 12;
const QUEUE_MAX = 5;
// Как часто проверять, освободилась ли сцена от рулетки и алерта
const POLL_MS = 120;

// Лотерея по одной через общую очередь сцены (stageQueue): сцена розыгрыша или список билетов.
// Пока она ждёт и идёт, новые алерты не выходят (`claimed`); уже показанный алерт доигрывает перед стартом.
// Длительность сцены фиксирована (shared/lottery.ts).
export const useLotteryStore = defineStore('lottery', () => {
  const current = ref<ActiveLottery | null>(null);
  const phase = ref<LotteryPhase>('intro');
  // Сколько барабанов уже встало (с последнего места к первому)
  const locked = ref(0);
  // Идёт показ сцены лотереи
  const busy = ref(false);
  // Показов в очереди и на экране вместе: пока они есть, алерты не выходят
  const pending = ref(0);
  const claimed = computed(() => pending.value > 0);
  // Измеренная длительность сцен: сколько от появления до ухода
  const log = ref<{ id: number; total: number; winners: number; ms: number }[]>([]);

  const queue: Omit<ActiveLottery, 'id'>[] = [];
  let seq = 0;

  const stage = useStageQueueStore();
  const after = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, ms)));

  // Ждём от момента `t0`, а не «ещё столько-то»: ошибки таймеров не копятся от шага к шагу
  const until = (t0: number, ms: number) => after(t0 + ms - performance.now());

  const playDraw = async (item: Extract<ActiveLottery, { kind: 'draw' }>) => {
    const count = item.payload.winners.length;
    const t0 = performance.now();
    locked.value = 0;
    phase.value = 'intro';
    current.value = item;

    await until(t0, LOTTERY_INTRO_MS);
    phase.value = 'draw';
    // Барабаны встают с последнего места к первому
    for (let place = count; place >= 1; place--) {
      await until(t0, LOTTERY_INTRO_MS + lotteryReelMs(place, count));
      locked.value++;
    }
    await until(t0, LOTTERY_INTRO_MS + LOTTERY_DRAW_MS);
    phase.value = 'finale';
    await until(t0, LOTTERY_INTRO_MS + LOTTERY_DRAW_MS + LOTTERY_FINALE_MS);

    current.value = null;
    log.value = [
      { id: item.id, total: item.payload.total, winners: count, ms: Math.round(performance.now() - t0) },
      ...log.value,
    ].slice(0, LOG_MAX);
  };

  const playNext = async (release: StageRelease) => {
    const next = queue.shift();
    if (!next) {
      pending.value = Math.max(0, pending.value - 1);
      release(0);
      return;
    }
    // Уже показанный алерт успевает доиграть; новые держит `claimed`
    while (useAlertsStore().current !== null) await after(POLL_MS);
    busy.value = true;
    const item = { ...next, id: ++seq } as ActiveLottery;
    if (item.kind === 'draw') await playDraw(item);
    else {
      current.value = item;
      await after(LOTTERY_PARTICIPANTS_SHOW_MS);
      current.value = null;
    }
    busy.value = false;
    pending.value = Math.max(0, pending.value - 1);
    release(LOTTERY_GAP_MS);
  };

  const enqueue = (item: Omit<ActiveLottery, 'id'>) => {
    if (queue.length >= QUEUE_MAX) {
      queue.shift();
      queue.push(item);
      return;
    }
    queue.push(item);
    pending.value++;
    stage.request('lottery', (release) => {
      void playNext(release);
    });
  };

  const onDraw = (payload: LotteryDrawPayload) => enqueue({ kind: 'draw', payload });
  const onParticipants = (payload: LotteryParticipantsPayload) => enqueue({ kind: 'participants', payload });

  return { current, phase, locked, busy, claimed, log, onDraw, onParticipants };
});
