<script setup lang="ts">
import type { HeroDefinition, HeroStats } from '#shared/heroes';
import type { Component } from 'vue';
import IconBoot from '~/components/icons/IconBoot.vue';
import IconHeartPlus from '~/components/icons/IconHeartPlus.vue';
import IconShield from '~/components/icons/IconShield.vue';
import IconSword from '~/components/icons/IconSword.vue';
import { buildPortraitStyle } from '~/utils/heroPortrait';

const props = defineProps<{
  hero: HeroDefinition;
  stats: HeroStats;
  maxStats: HeroStats;
  state: 'equipped' | 'owned' | 'free' | 'affordable' | 'locked';
  shortfall: number;
  prefix: string;
}>();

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

const portraitStyle = computed(() => buildPortraitStyle(props.hero));
const dimmed = computed(() => props.state === 'locked');
const price = computed(() => props.hero.price.toLocaleString('en-US'));
const command = computed(() =>
  props.state === 'owned' ? `${props.prefix}use hero ${props.hero.id}` : `${props.prefix}buy hero ${props.hero.id}`,
);
</script>

<template>
  <div
    class="bg-glass-obsidian/85 flex w-60 flex-col items-center gap-y-3 rounded-2xl border-2 px-4 pt-4 pb-4"
    :class="[
      state === 'equipped' ? 'border-teal-300/65' : 'border-amber-200/18',
      dimmed ? 'opacity-80' : '',
    ]"
    :data-hero="hero.id"
    :data-state="state"
  >
    <div
      class="size-36 shrink-0 overflow-hidden rounded-full border-2 border-amber-200/40 bg-zinc-950/65 shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
      :style="portraitStyle"
      role="img"
      :aria-label="hero.name"
    />

    <span class="text-3xl leading-none font-bold text-white">{{ hero.name }}</span>

    <div class="flex w-full flex-col gap-y-2">
      <div
        v-for="row in rows"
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
        <span class="w-11 shrink-0 text-base font-bold tracking-wider text-zinc-400">{{ row.label }}</span>
        <span class="fox-mono w-10 shrink-0 text-right text-xl leading-none font-bold text-white">{{ row.value }}</span>
        <span
          class="flex h-2.5 min-w-0 flex-1 items-center gap-0.5"
          aria-hidden="true"
        >
          <span
            v-for="cell in BAR_CELLS"
            :key="cell"
            class="h-full flex-1 rounded-xs"
            :class="cell <= row.filled ? row.bar : 'bg-white/12'"
          />
        </span>
      </div>
    </div>

    <div class="mt-1 flex w-full flex-col items-center gap-y-1.5">
      <div
        v-if="state === 'equipped'"
        class="w-full rounded-xl border-2 border-teal-300/60 bg-teal-400/20 py-1.5 text-center text-xl font-bold tracking-wide text-teal-200 uppercase"
      >
        Equipped
      </div>
      <div
        v-else-if="state === 'owned'"
        class="w-full rounded-xl border-2 border-teal-300/45 py-1.5 text-center text-xl font-bold tracking-wide text-teal-200/90 uppercase"
      >
        Owned
      </div>
      <div
        v-else-if="state === 'free'"
        class="w-full rounded-xl border-2 border-amber-200/45 bg-amber-200/16 py-1.5 text-center text-xl font-bold tracking-wide text-glass-brass-text uppercase"
      >
        Free
      </div>
      <div
        v-else
        class="flex w-full items-center justify-center gap-x-2 rounded-xl py-1.5"
        :class="state === 'affordable' ? 'bg-glass-brass text-zinc-950' : 'border-2 border-rose-400/55 text-rose-300'"
      >
        <IconCoin
          aria-hidden="true"
          class="size-8"
          :class="state === 'affordable' ? 'text-zinc-950/80' : 'text-rose-300'"
        />
        <span class="fox-mono text-3xl leading-none font-bold">{{ price }}</span>
      </div>

      <span
        v-if="state === 'locked'"
        class="text-base leading-none font-bold text-rose-300"
      >
        need {{ shortfall.toLocaleString('en-US') }} more
      </span>
      <span
        v-else-if="state !== 'equipped' && state !== 'free'"
        class="fox-mono text-sm leading-none font-medium text-zinc-400"
      >
        {{ command }}
      </span>
    </div>
  </div>
</template>
