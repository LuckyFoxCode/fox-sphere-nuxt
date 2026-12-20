import { defineStore } from 'pinia';
import type { LeaderboardShowPayload } from '#shared/events';

export type ActiveLeaderboard = LeaderboardShowPayload & { id: number };

// Сколько карточка висит на экране
export const LEADERBOARD_SHOW_MS = 9000;
const GAP_MS = 400;
const QUEUE_MAX = 5;

// Карточки лидерборда по одной через общую очередь сцены (stageQueue): не накладываются на магазин,
// профиль, рулетку, лотерею, башню и рейд-босса.
export const useLeaderboardStore = defineStore('leaderboard', () => {
  const current = ref<ActiveLeaderboard | null>(null);
  const queue: LeaderboardShowPayload[] = [];
  let seq = 0;

  const stage = useStageQueueStore();

  const onShow = (payload: LeaderboardShowPayload) => {
    if (queue.length >= QUEUE_MAX) {
      queue.shift();
      queue.push(payload);
      return;
    }
    queue.push(payload);
    stage.request('leaderboard', (release) => {
      const next = queue.shift();
      if (!next) {
        release(0);
        return;
      }
      current.value = { ...next, id: ++seq };
      setTimeout(() => {
        current.value = null;
        release(GAP_MS);
      }, LEADERBOARD_SHOW_MS);
    });
  };

  return { current, onShow };
});
