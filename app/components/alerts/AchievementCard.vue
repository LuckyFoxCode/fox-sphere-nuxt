<script setup lang="ts">
// Ачивка получена: компактная карточка в духе HeroLevelUpCard. Слева значок категории (готовая картинка
// или SVG-значок, как в профиле), справа название, ник и ступень. Если один зритель открыл сразу несколько
// ачивок, они показываются одной карточкой с мини-значками в ряд.
import { achievementArtPath, findCategory } from '#shared/achievements';
import type { AchievementUnlockedPayload } from '#shared/events';
import { achievementAccent, achievementRarityLabel } from '~/utils/achievements';

const MAX_BATCH_BADGES = 4;

const props = defineProps<{
  payload?: AchievementUnlockedPayload;
  items?: AchievementUnlockedPayload[];
}>();

const list = computed<AchievementUnlockedPayload[]>(() => {
  if (props.items && props.items.length > 0) return props.items;
  return props.payload ? [props.payload] : [];
});
const lead = computed(() => list.value[0]);
const isBatch = computed(() => list.value.length > 1);
const maxRarity = computed(() => list.value.reduce((max, item) => Math.max(max, item.rarity), 1));

const describe = (item: AchievementUnlockedPayload) => {
  const category = findCategory(item.category);
  const art = category ? achievementArtPath(category, item.level) : null;
  const title = category?.title ?? item.category;
  const levels = category?.thresholds.length ?? item.level;
  const accent = achievementAccent(item.rarity);
  return { item, art, title, levels, accent };
};

const single = computed(() => (lead.value ? describe(lead.value) : null));
const visibleBatch = computed(() => list.value.slice(0, MAX_BATCH_BADGES).map(describe));
const extraCount = computed(() => Math.max(0, list.value.length - MAX_BATCH_BADGES));

const ariaLabel = computed(() => {
  if (!single.value) return 'Achievement unlocked';
  if (isBatch.value) {
    return `${single.value.item.username} unlocked ${list.value.length} achievements`;
  }
  return `Achievement unlocked — ${single.value.item.username} — ${single.value.title}, level ${single.value.item.level} of ${single.value.levels}`;
});
</script>

<template>
  <GlassFrame
    v-if="single && !isBatch"
    surface="strong"
    role="status"
    :aria-label="ariaLabel"
    :class="maxRarity >= 3 && 'fox-sheen'"
    class="flex w-105 items-center gap-x-4 overflow-hidden rounded-2xl py-3 pr-4 pl-3"
    style="--sheen-delay: 280ms"
  >
    <div class="plate plate-media flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-200/30 bg-amber-300/12">
      <img v-if="single.art" :src="single.art" :alt="single.title" class="plate-icon size-24 object-contain" draggable="false" />
      <AchievementIcon v-else :category="single.item.category" :rarity="single.item.rarity" class="plate-icon size-24" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-y-2">
      <span class="text-[10px] leading-none font-bold tracking-[0.17em] text-glass-brass uppercase">achievement unlocked</span>

      <div class="flex flex-col gap-y-1">
        <span class="truncate text-2xl leading-tight font-bold text-white">{{ single.title }}</span>
        <span class="truncate text-sm leading-tight font-medium text-zinc-300/80">{{ single.item.username }}</span>
      </div>

      <div class="flex items-center gap-x-2.5">
        <span class="fox-mono text-3xl leading-none font-bold" :style="{ color: single.accent }">{{ single.item.level }}</span>
        <span class="fox-mono text-lg leading-none font-bold text-zinc-400">/ {{ single.levels }}</span>
        <span class="text-xs font-bold tracking-[0.12em] uppercase" :style="{ color: single.accent }">
          {{ achievementRarityLabel(single.item.rarity) }}
        </span>
      </div>
    </div>
  </GlassFrame>

  <GlassFrame
    v-else-if="single && isBatch"
    surface="strong"
    role="status"
    :aria-label="ariaLabel"
    :class="maxRarity >= 3 && 'fox-sheen'"
    class="flex w-115 flex-col gap-y-3 overflow-hidden rounded-2xl px-4 py-3.5"
    style="--sheen-delay: 280ms"
  >
    <div class="flex items-center justify-between gap-x-3">
      <div class="flex min-w-0 flex-col gap-y-0.5">
        <span class="text-[10px] leading-none font-bold tracking-[0.17em] text-glass-brass uppercase">achievements unlocked</span>
        <span class="truncate text-lg leading-tight font-bold text-white">{{ single.item.username }}</span>
      </div>
      <span class="fox-mono shrink-0 rounded-full border border-glass-brass/40 bg-glass-brass/15 px-2.5 py-0.5 text-sm font-bold text-glass-brass-text">
        ×{{ list.length }}
      </span>
    </div>

    <div class="flex items-stretch gap-2.5">
      <div
        v-for="entry in visibleBatch"
        :key="`${entry.item.category}:${entry.item.level}`"
        class="flex min-w-0 flex-1 flex-col items-center gap-y-1.5 rounded-xl border border-amber-200/20 bg-white/5 px-2 py-2"
      >
        <div class="flex size-12 items-center justify-center">
          <img v-if="entry.art" :src="entry.art" :alt="entry.title" class="size-11 object-contain" draggable="false" />
          <AchievementIcon v-else :category="entry.item.category" :rarity="entry.item.rarity" class="size-11" />
        </div>
        <span class="w-full truncate text-center text-[11px] leading-tight font-semibold text-zinc-100">{{ entry.title }}</span>
        <span class="fox-mono text-[10px] leading-none font-bold" :style="{ color: entry.accent }">
          LV {{ entry.item.level }}/{{ entry.levels }}
        </span>
      </div>
      <div
        v-if="extraCount > 0"
        class="flex shrink-0 items-center justify-center rounded-xl border border-glass-brass/30 bg-glass-brass/10 px-2.5"
      >
        <span class="fox-mono text-sm font-bold text-glass-brass-text">+{{ extraCount }}</span>
      </div>
    </div>
  </GlassFrame>
</template>
