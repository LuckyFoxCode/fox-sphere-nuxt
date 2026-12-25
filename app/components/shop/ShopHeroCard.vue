<script setup lang="ts">
import type { HeroDefinition, HeroRole, HeroStats } from '#shared/heroes';
import type { Component } from 'vue';
import IconBoot from '~/components/icons/IconBoot.vue';
import IconHeartPlus from '~/components/icons/IconHeartPlus.vue';
import IconShield from '~/components/icons/IconShield.vue';
import IconSword from '~/components/icons/IconSword.vue';
import { buildPortraitStyle } from '~/utils/heroPortrait';

const props = withDefaults(
  defineProps<{
    hero: HeroDefinition;
    stats: HeroStats;
    maxStats: HeroStats;
    state: 'equipped' | 'owned' | 'free' | 'affordable' | 'locked';
    shortfall: number;
    prefix: string;
    index?: number;
  }>(),
  { index: 0 },
);

// Иконки и подписи те же, что в профиле; цвета на два шейда светлее для тёмного фона
const STAT_ROWS = [
  { key: 'health', label: 'HP', icon: IconHeartPlus, iconClass: 'size-7 text-rose-300', bar: 'bg-rose-300' },
  { key: 'attack', label: 'ATK', icon: IconSword, iconClass: 'size-7 text-orange-300', bar: 'bg-orange-300' },
  { key: 'defense', label: 'DEF', icon: IconShield, iconClass: 'size-8 text-sky-300', bar: 'bg-sky-300' },
  { key: 'speed', label: 'SPD', icon: IconBoot, iconClass: 'size-7 text-emerald-300', bar: 'bg-emerald-300' },
] as const satisfies readonly {
  key: keyof HeroStats;
  label: string;
  icon: Component;
  iconClass: string;
  bar: string;
}[];

const BAR_CELLS = 8;

const rows = computed(() =>
  STAT_ROWS.map((row) => {
    const share = props.maxStats[row.key] > 0 ? props.stats[row.key] / props.maxStats[row.key] : 0;
    return {
      ...row,
      value: `${Math.round(props.stats[row.key] * 10) / 10}`,
      filled: Math.max(1, Math.round(share * BAR_CELLS)),
    };
  }),
);

const ROLE_LABEL: Record<HeroRole, string> = {
  tank: 'Tank',
  assassin: 'Assassin',
  fighter: 'Fighter',
  mage: 'Mage',
  ranger: 'Ranger',
};

const portraitStyle = computed(() => buildPortraitStyle(props.hero));
const dimmed = computed(() => props.state === 'locked');
const hasSheen = computed(() => props.state === 'equipped' || props.state === 'affordable');
const cardBaseDelay = computed(() => props.index * 65);
const price = computed(() => props.hero.price.toLocaleString('en-US'));
const command = computed(() =>
  props.state === 'owned' ? `${props.prefix}use hero ${props.hero.id}` : `${props.prefix}buy hero ${props.hero.id}`,
);
</script>

<template>
  <div
    class="flex w-60 flex-col items-center gap-y-3 rounded-xl border px-4 pt-4 pb-4"
    :class="[
      state === 'equipped'
        ? 'border-teal-300/45 bg-teal-400/[0.045]'
        : 'border-white/8 bg-white/[0.03]',
      hasSheen ? 'fox-sheen' : '',
      dimmed ? 'opacity-78' : '',
    ]"
    :style="hasSheen ? { '--sheen-delay': `${440 + cardBaseDelay}ms` } : undefined"
    :data-hero="hero.id"
    :data-state="state"
  >
    <div
      class="shop-portrait size-36 shrink-0 overflow-hidden rounded-full border bg-zinc-950/65 shadow-[0_8px_22px_rgba(0,0,0,0.5)]"
      :class="state === 'equipped' ? 'border-teal-300/55' : 'border-amber-200/30'"
      :style="{ ...portraitStyle, animationDelay: `${110 + cardBaseDelay}ms` }"
      role="img"
      :aria-label="hero.name"
    />

    <div class="flex flex-col items-center gap-y-1">
      <span class="text-2xl leading-none font-bold tracking-wide text-white">{{ hero.name }}</span>
      <span class="rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.12em] text-zinc-300 uppercase">
        {{ ROLE_LABEL[hero.role] }}
      </span>
    </div>

    <div class="flex w-full flex-col gap-y-2">
      <div
        v-for="(row, rowIndex) in rows"
        :key="row.key"
        :data-stat="row.key"
        class="flex items-center gap-x-2"
      >
        <component
          :is="row.icon"
          aria-hidden="true"
          class="shrink-0"
          :class="row.iconClass"
        />
        <span class="w-10 shrink-0 text-[13px] font-semibold tracking-wider text-zinc-400">{{ row.label }}</span>
        <span class="fox-mono w-10 shrink-0 text-right text-lg leading-none font-semibold text-white">{{ row.value }}</span>
        <span
          class="flex h-2 min-w-0 flex-1 items-center gap-0.5"
          aria-hidden="true"
        >
          <span
            v-for="cell in BAR_CELLS"
            :key="cell"
            class="h-full flex-1 rounded-xs"
            :class="cell <= row.filled ? [row.bar, 'shop-cell-fill'] : 'bg-white/10'"
            :style="
              cell <= row.filled
                ? { animationDelay: `${190 + cardBaseDelay + rowIndex * 45 + (cell - 1) * 28}ms` }
                : undefined
            "
          />
        </span>
      </div>
    </div>

    <div class="mt-1 flex w-full flex-col items-center gap-y-1.5">
      <div
        v-if="state === 'equipped'"
        class="w-full rounded-lg border border-teal-300/45 bg-teal-400/12 py-2 text-center text-sm font-bold tracking-[0.12em] text-teal-200 uppercase"
      >
        Equipped
      </div>
      <div
        v-else-if="state === 'owned'"
        class="w-full rounded-lg border border-teal-300/30 bg-white/[0.03] py-2 text-center text-sm font-bold tracking-[0.12em] text-teal-200/85 uppercase"
      >
        Owned
      </div>
      <div
        v-else-if="state === 'free'"
        class="w-full rounded-lg border border-amber-200/35 bg-amber-200/12 py-2 text-center text-sm font-bold tracking-[0.12em] text-glass-brass-text uppercase"
      >
        Free
      </div>
      <div
        v-else
        class="flex w-full items-center justify-center gap-x-2 rounded-lg border py-1.5"
        :class="
          state === 'affordable'
            ? 'border-amber-200/45 bg-amber-200/14 text-glass-brass-text'
            : 'border-rose-400/35 bg-rose-500/[0.07] text-rose-200/90'
        "
      >
        <IconCoin
          aria-hidden="true"
          class="size-6"
          :class="state === 'affordable' ? 'text-glass-brass' : 'text-rose-300/85'"
        />
        <span class="fox-mono text-2xl leading-none font-bold">{{ price }}</span>
      </div>

      <span
        v-if="state === 'locked'"
        class="text-xs leading-none font-semibold text-rose-300/85"
      >
        Need {{ shortfall.toLocaleString('en-US') }} more
      </span>
      <span
        v-else-if="state !== 'equipped' && state !== 'free'"
        class="fox-mono text-xs leading-none font-medium text-zinc-400"
      >
        {{ command }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.shop-portrait {
  animation: shop-portrait-in 320ms var(--glass-ease-out) both;
}

.shop-cell-fill {
  transform-origin: left center;
  animation: shop-cell-in 210ms var(--glass-ease-out) both;
}

@keyframes shop-portrait-in {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes shop-cell-in {
  from {
    opacity: 0;
    transform: scaleX(0);
  }
  to {
    opacity: 1;
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .shop-portrait,
  .shop-cell-fill {
    animation: none !important;
  }
}
</style>
