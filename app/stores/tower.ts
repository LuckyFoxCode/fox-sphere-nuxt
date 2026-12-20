import { defineStore } from 'pinia';
import type { StageRelease } from './stageQueue';
import type { TowerFightPayload } from '#shared/events';

// Бои башни по одному через общую очередь сцены (stageQueue): не накладываются на магазин,
// профиль, лидерборд, рулетку, лотерею и рейд-босса.
const QUEUE_MAX = 10;
const GAP_MS = 500;

export const useTowerStore = defineStore('tower', () => {
  const current = ref<TowerFightPayload | null>(null);
  const queue: TowerFightPayload[] = [];
  let mounted = false;
  let activeRelease: StageRelease | null = null;

  const stage = useStageQueueStore();

  const releaseActive = (gapMs = GAP_MS) => {
    current.value = null;
    const release = activeRelease;
    activeRelease = null;
    release?.(gapMs);
  };

  const setMounted = (value: boolean) => {
    mounted = value;
    // Если виджет выключили или размонтировали посреди боя, отпускаем общую очередь сцены
    if (!value && activeRelease) releaseActive(0);
  };

  const onFight = (payload: TowerFightPayload) => {
    if (queue.length >= QUEUE_MAX) return;
    queue.push(payload);
    stage.request('tower', (release) => {
      const next = queue.shift();
      if (!next || !mounted) {
        release(0);
        return;
      }
      activeRelease = release;
      current.value = next;
    });
  };

  // Арена доиграла бой и сама дёргает это: освободить очередь сцены
  const finish = () => {
    releaseActive(GAP_MS);
  };

  return { current, setMounted, onFight, finish };
});
