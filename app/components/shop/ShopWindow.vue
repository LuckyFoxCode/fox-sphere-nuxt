<script setup lang="ts">
// Витрина героев в теме Fox Glass. Шрифты крупные: на стриме окно читают с экрана телефона.
// Статы и иконки те же, что в карточке профиля (HP, ATK, DEF, SPD). Полоски статов считаются от лучшего героя каталога.
import { getHeroById, getHeroStats, getShopHeroes, type HeroStats } from '#shared/heroes';
import type { ShopShowPayload } from '#shared/events';
import { countPages, pageSlice, SHOP_PAGE_MS } from '~/utils/shopPaging';

const props = defineProps<{ shop: ShopShowPayload }>();

const balance = computed(() => props.shop.coins.toLocaleString('en-US'));

const shopHeroes = computed(() =>
  props.shop.shopHeroIds?.length ? props.shop.shopHeroIds.map((id) => getHeroById(id)) : getShopHeroes(),
);

const maxStats = computed<HeroStats>(() => {
  const all = shopHeroes.value.map((hero) => getHeroStats(hero.id, 1));
  return {
    health: Math.max(...all.map((stats) => stats.health)),
    attack: Math.max(...all.map((stats) => stats.attack)),
    defense: Math.max(...all.map((stats) => stats.defense)),
    speed: Math.max(...all.map((stats) => stats.speed)),
  };
});

type ShopState = 'equipped' | 'owned' | 'free' | 'affordable' | 'locked';

const cards = computed(() =>
  shopHeroes.value.map((hero) => {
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
  <GlassFrame corners surface="strong" class="flex w-198 flex-col items-stretch gap-y-4 rounded-2xl px-6 pt-5 pb-5">
    <div class="flex items-center justify-between gap-x-6 border-b pb-3" style="border-color: var(--glass-divider)">
      <div class="flex items-center gap-x-3 text-xl font-bold tracking-[0.06em] text-white uppercase">
        <span class="flex size-8 items-center justify-center rounded-lg border border-amber-200/28 bg-amber-200/10 text-glass-brass-soft">
          <IconFoxMark
            aria-hidden="true"
            class="size-4.5"
          />
        </span>
        Hero Shop
      </div>

      <div
        class="flex items-center gap-x-2 rounded-lg bg-white/[0.05] px-3 py-1.5"
        :aria-label="`${shop.displayName}: ${balance} coins`"
      >
        <IconCoin
          aria-hidden="true"
          class="size-6 text-glass-brass"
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
        <div
          v-for="(card, index) in visibleCards"
          :key="card.hero.id"
          class="fox-row-rise"
          :style="{ animationDelay: `${60 + index * 65}ms` }"
        >
          <ShopHeroCard
            :hero="card.hero"
            :stats="card.stats"
            :max-stats="maxStats"
            :state="card.state"
            :shortfall="card.shortfall"
            :prefix="shop.prefix"
            :index="index"
          />
        </div>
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
        class="h-2.5 rounded-full transition-[width,background-color] duration-300"
        :class="index - 1 === page ? 'bg-glass-brass-soft w-10' : 'bg-white/15 w-3'"
      />
      <span class="fox-mono ml-1 text-lg font-bold text-zinc-400">{{ page + 1 }} / {{ pageCount }}</span>
    </div>
  </GlassFrame>
</template>
