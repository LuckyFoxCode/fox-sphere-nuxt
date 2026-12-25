import { defineStore } from 'pinia';
import type { ShopShowPayload } from '#shared/events';
import { getShopHeroes } from '#shared/heroes';
import { countPages, SHOP_PAGE_MS } from '~/utils/shopPaging';

export type ActiveShop = ShopShowPayload & { id: number };

const SHOP_MIN_SHOW_MS = 12_000;
const SHOP_MAX_SHOW_MS = 28_000;

// Сколько окно висит на экране: ровно один проход по открытым страницам (для 6 героев — 14 с),
// с разумным потолком, чтобы витрина не занимала экран слишком долго.
export const shopShowDurationMs = (heroCount: number): number =>
  Math.min(SHOP_MAX_SHOW_MS, Math.max(SHOP_MIN_SHOW_MS, countPages(heroCount) * SHOP_PAGE_MS));

export const SHOP_SHOW_MS = shopShowDurationMs(getShopHeroes().length);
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
      const durationMs = shopShowDurationMs(next.shopHeroIds?.length ?? getShopHeroes().length);
      setTimeout(() => {
        current.value = null;
        release(SHOP_GAP_MS);
      }, durationMs);
    });
  };

  return { current, onShow };
});
