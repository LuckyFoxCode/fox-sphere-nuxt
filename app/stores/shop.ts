import { defineStore } from 'pinia';
import type { ShopShowPayload } from '#shared/events';
import { HEROES } from '#shared/heroes';
import { countPages, SHOP_PAGE_MS } from '~/utils/shopPaging';

export type ActiveShop = ShopShowPayload & { id: number };

// Сколько окно висит на экране: каждая страница героев получает своё время, чтобы статы успели прочесть
export const SHOP_SHOW_MS = Math.max(12000, countPages(HEROES.length) * SHOP_PAGE_MS);
const SHOP_GAP_MS = 400;
const QUEUE_MAX = 5;

// Окна магазина по одному через общую очередь сцены (stageQueue): не накладываются на профиль,
// лидерборд, рулетку, лотерею, башню и рейд-босса.
export const useShopStore = defineStore('shop', () => {
  const current = ref<ActiveShop | null>(null);
  const queue: ShopShowPayload[] = [];
  let seq = 0;

  const stage = useStageQueueStore();

  const onShow = (payload: ShopShowPayload) => {
    if (queue.length >= QUEUE_MAX) {
      queue.shift();
      queue.push(payload);
      return;
    }
    queue.push(payload);
    stage.request('shop', (release) => {
      const next = queue.shift();
      if (!next) {
        release(0);
        return;
      }
      current.value = { ...next, id: ++seq };
      setTimeout(() => {
        current.value = null;
        release(SHOP_GAP_MS);
      }, SHOP_SHOW_MS);
    });
  };

  return { current, onShow };
});
