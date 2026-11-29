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
  <StickerFrame role="status" :aria-label="ariaLabel" class="w-105 gap-x-4 py-3 pr-4 pl-3">
    <div class="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-paper-amber text-sticker-body">
      <img v-if="art" :src="art" :alt="title" class="size-24 object-contain" draggable="false" />
      <AchievementIcon v-else :category="payload.category" :rarity="payload.rarity" class="size-24" />
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-y-2">
      <span class="text-[10px] leading-none font-bold tracking-[0.17em] text-sticker-muted uppercase">achievement unlocked</span>

      <div class="flex flex-col gap-y-1">
        <span class="truncate text-2xl leading-tight font-bold">{{ title }}</span>
        <span class="truncate text-sm leading-tight font-medium text-sticker-muted">{{ payload.username }}</span>
      </div>

      <div class="flex items-center gap-x-2.5">
        <span class="text-3xl leading-none font-extrabold tabular-nums" :style="{ color: accent }">{{ payload.level }}</span>
        <span class="text-lg leading-none font-bold text-sticker-muted tabular-nums">/ {{ levels }}</span>
        <span class="text-xs font-bold tracking-[0.12em] uppercase" :style="{ color: accent }">
          {{ achievementRarityLabel(payload.rarity) }}
        </span>
      </div>
    </div>
  </StickerFrame>
</template>
