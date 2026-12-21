<script setup lang="ts">
// Ачивка получена: компактная карточка в духе HeroLevelUpCard. Слева значок категории на бумаге (готовая картинка
// или SVG-значок, как в профиле), справа название, ник и ступень. Цвет ступени несёт сам значок и число.
import { achievementArtPath, findCategory } from '#shared/achievements';
import type { AchievementUnlockedPayload } from '#shared/events';
import { achievementAccent, achievementRarityLabel } from '~/utils/achievements';

const props = defineProps<{ payload: AchievementUnlockedPayload }>();

const category = computed(() => findCategory(props.payload.category));
const art = computed(() => (category.value ? achievementArtPath(category.value, props.payload.level) : null));
const title = computed(() => category.value?.title ?? props.payload.category);
const levels = computed(() => category.value?.thresholds.length ?? props.payload.level);
const accent = computed(() => achievementAccent(props.payload.rarity));

const ariaLabel = computed(
  () => `Achievement unlocked — ${props.payload.username} — ${title.value}, level ${props.payload.level} of ${levels.value}`,
);
</script>

<template>
  <GlassFrame
    surface="strong"
    role="status"
    :aria-label="ariaLabel"
    :class="payload.rarity >= 3 && 'fox-sheen'"
    class="flex w-105 items-center gap-x-4 overflow-hidden rounded-2xl py-3 pr-4 pl-3"
    style="--sheen-delay: 280ms"
  >
    <div class="plate plate-media flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-200/30 bg-amber-300/12">
      <img v-if="art" :src="art" :alt="title" class="plate-icon size-24 object-contain" draggable="false" />
      <AchievementIcon v-else :category="payload.category" :rarity="payload.rarity" class="plate-icon size-24" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-y-2">
      <span class="text-[10px] leading-none font-bold tracking-[0.17em] text-glass-brass uppercase">achievement unlocked</span>

      <div class="flex flex-col gap-y-1">
        <span class="truncate text-2xl leading-tight font-bold text-white">{{ title }}</span>
        <span class="truncate text-sm leading-tight font-medium text-zinc-300/80">{{ payload.username }}</span>
      </div>

      <div class="flex items-center gap-x-2.5">
        <span class="fox-mono text-3xl leading-none font-bold" :style="{ color: accent }">{{ payload.level }}</span>
        <span class="fox-mono text-lg leading-none font-bold text-zinc-400">/ {{ levels }}</span>
        <span class="text-xs font-bold tracking-[0.12em] uppercase" :style="{ color: accent }">
          {{ achievementRarityLabel(payload.rarity) }}
        </span>
      </div>
    </div>
  </GlassFrame>
</template>
