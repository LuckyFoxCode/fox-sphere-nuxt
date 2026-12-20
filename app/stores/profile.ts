import { defineStore } from 'pinia';
import type { ProfileShowPayload } from '#shared/events';

export type ActiveProfile = ProfileShowPayload & { id: number };

// Сколько карточка висит на экране
export const PROFILE_SHOW_MS = 9000;
const PROFILE_GAP_MS = 400;
const QUEUE_MAX = 10;

// Карточки профиля по одной через общую очередь сцены (stageQueue): не накладываются на магазин,
// лидерборд, рулетку, лотерею, башню и рейд-босса.
export const useProfileStore = defineStore('profile', () => {
  const current = ref<ActiveProfile | null>(null);
  const queue: ProfileShowPayload[] = [];
  let seq = 0;

  const stage = useStageQueueStore();

  const onShow = (payload: ProfileShowPayload) => {
    if (queue.length >= QUEUE_MAX) {
      queue.shift();
      queue.push(payload);
      return;
    }
    queue.push(payload);
    stage.request('profile', (release) => {
      const next = queue.shift();
      if (!next) {
        release(0);
        return;
      }
      current.value = { ...next, id: ++seq };
      setTimeout(() => {
        current.value = null;
        release(PROFILE_GAP_MS);
      }, PROFILE_SHOW_MS);
    });
  };

  return { current, onShow };
});
