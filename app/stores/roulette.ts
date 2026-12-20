import { defineStore } from 'pinia';
import type { StageRelease } from './stageQueue';
import type { RouletteSpinResultPayload } from '#shared/events';
import {
  ROULETTE_GAP_MS,
  ROULETTE_JACKPOT_SHOW_MS,
  ROULETTE_RESULT_SHOW_MS,
  ROULETTE_SPIN_ANIMATION_MS,
} from '#shared/roulette';

// spinning — лента крутится; result — лента встала на призе;
// jackpot — после секунды на ленте весь экран занимает джекпот (тайминги старого fox-sphere)
export type SpinPhase = 'spinning' | 'result' | 'jackpot';

export type ActiveSpin = RouletteSpinResultPayload & { id: number };

const JACKPOT_TAPE_MS = 1000;
const QUEUE_MAX = 20;

// Вращения по одному через общую очередь сцены (stageQueue): не накладываются на лотерею,
// магазин, профиль, лидерборд, башню и рейд-босса.
export const useRouletteStore = defineStore('roulette', () => {
  const current = ref<ActiveSpin | null>(null);
  const phase = ref<SpinPhase>('spinning');

  const queue: RouletteSpinResultPayload[] = [];
  // true, пока идёт вращение или показ результата/джекпота: этого ждёт алерт сундука
  const busy = ref(false);
  let seq = 0;

  const stage = useStageQueueStore();
  const after = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const playNext = async (release: StageRelease) => {
    const next = queue.shift();
    if (!next) {
      release(0);
      return;
    }
    busy.value = true;
    current.value = { ...next, id: ++seq };
    phase.value = 'spinning';
    await after(ROULETTE_SPIN_ANIMATION_MS);
    phase.value = 'result';
    if (next.jackpotWon) {
      await after(JACKPOT_TAPE_MS);
      phase.value = 'jackpot';
      await after(ROULETTE_JACKPOT_SHOW_MS - JACKPOT_TAPE_MS);
    } else {
      await after(ROULETTE_RESULT_SHOW_MS);
    }
    current.value = null;
    busy.value = false;
    // Короче паузы бота: следующее событие застаёт сцену свободной
    release(ROULETTE_GAP_MS - 100);
  };

  const onSpin = (payload: RouletteSpinResultPayload) => {
    if (queue.length >= QUEUE_MAX) {
      queue.shift();
      queue.push(payload);
      return;
    }
    queue.push(payload);
    stage.request('roulette', (release) => {
      void playNext(release);
    });
  };

  return { current, phase, busy, onSpin };
});
