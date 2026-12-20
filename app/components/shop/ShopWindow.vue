<script setup lang="ts">
// Витрина героев в теме Fox Glass. Шрифты крупные: на стриме окно читают с экрана телефона.
// Статы и иконки те же, что в карточке профиля (HP, ATK, DEF, SPD). Полоски статов считаются от лучшего героя каталога.
import { HEROES, getHeroStats, type HeroStats } from '#shared/heroes';
import type { ShopShowPayload } from '#shared/events';
import { countPages, pageSlice, SHOP_PAGE_MS } from '~/utils/shopPaging';

const props = defineProps<{ shop: ShopShowPayload }>();

const balance = computed(() => props.shop.coins.toLocaleString('en-US'));

const maxStats = computed<HeroStats>(() => {
  const all = HEROES.map((hero) => getHeroStats(hero.id, 1));
  return {
    health: Math.max(...all.map((stats) => stats.health)),
    attack: Math.max(...all.map((stats) => stats.attack)),
    defense: Math.max(...all.map((stats) => stats.defense)),
    speed: Math.max(...all.map((stats) => stats.speed)),
  };
});

type ShopState = 'equipped' | 'owned' | 'free' | 'affordable' | 'locked';

const cards = computed(() =>
  HEROES.map((hero) => {
    const owned = props.shop.ownedHeroIds.includes(hero.id);
    const state: ShopState = !owned
      ? hero.price === 0
        ? 'free'
        : hero.price <= props.shop.coins
          ? 'affordable'
          : 'locked'
      : props.shop.activeHeroId === hero.id
        ? 'equipped'
        : 'owned';
    return {
      hero,
      state,
      stats: getHeroStats(hero.id, 1),
      shortfall: Math.max(0, hero.price - props.shop.coins),
    };
  }),
);

// Больше трёх героев - страницы, которые сменяются сами; зрители оверлей не листают, он некликабельный
const pageCount = computed(() => countPages(cards.value.length));
const page = ref(0);
const visibleCards = computed(() => pageSlice(cards.value, page.value));
let pager: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  if (pageCount.value > 1) pager = setInterval(() => (page.value = (page.value + 1) % pageCount.value), SHOP_PAGE_MS);
});
onBeforeUnmount(() => clearInterval(pager));
</script>

<template>
  <GlassFrame surface="strong" class="flex w-198 flex-col items-stretch gap-y-4 rounded-2xl px-5 pt-4 pb-5">
    <div class="flex items-center justify-between gap-x-6">
      <div class="flex items-center gap-x-3 text-2xl font-bold text-white">
        <span class="flex size-9 items-center justify-center rounded-xl border border-amber-200/30 bg-amber-200/14 text-glass-brass-text">
          <IconStar
            aria-hidden="true"
            class="size-5"
          />
        </span>
        Hero shop
      </div>

      <div
        class="flex items-center gap-x-2 rounded-xl border border-amber-200/22 bg-white/6 px-3.5 py-1.5"
        :aria-label="`${shop.displayName}: ${balance} coins`"
      >
        <IconCoin
          aria-hidden="true"
          class="size-7 text-glass-brass"
        />
        <span class="fox-mono text-2xl leading-none font-bold text-glass-brass-text">{{ balance }}</span>
      </div>
    </div>

    <Transition
      name="shop-page"
      mode="out-in"
    >
      <div
        :key="page"
        class="flex justify-center gap-x-4"
      >
        <ShopHeroCard
          v-for="card in visibleCards"
          :key="card.hero.id"
          :hero="card.hero"
          :stats="card.stats"
          :max-stats="maxStats"
          :state="card.state"
          :shortfall="card.shortfall"
          :prefix="shop.prefix"
        />
      </div>
    </Transition>

    <div
      v-if="pageCount > 1"
      class="flex items-center justify-center gap-x-3"
      :aria-label="`page ${page + 1} of ${pageCount}`"
    >
      <span
        v-for="index in pageCount"
        :key="index"
        class="h-2.5 rounded-full transition-all duration-300"
        :class="index - 1 === page ? 'bg-glass-brass-soft w-10' : 'bg-white/15 w-3'"
      />
      <span class="fox-mono ml-1 text-lg font-bold text-zinc-400">{{ page + 1 }} / {{ pageCount }}</span>
    </div>
  </GlassFrame>
</template>
