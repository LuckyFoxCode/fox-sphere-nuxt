<script setup lang="ts">
// Уровень и XP стрима в шапке: кольцо ранга, компактный прогресс и 24 плоские ячейки.
// Виден постоянно, как только бот прислал состояние.
const STREAM_XP_CELLS = 24;
const stream = useStreamStore();

const percent = computed(() => {
  const state = stream.state;
  if (!state) return 0;
  const value = ((state.newXp - state.startXp) / (state.maxXp - state.startXp)) * 100;
  return Math.min(Math.max(value, 0), 100);
});

const formatXp = (value: number): string => {
  if (value >= 10_000) {
    const compact = (value / 1000).toFixed(1).replace(/\.0$/, '');
    return `${compact}k`;
  }
  return value.toLocaleString('en-US');
};

// Как в старой шапке: ячейка и процент округляются вниз
const filled = computed(() => Math.floor((percent.value / 100) * STREAM_XP_CELLS));

const cellClass = (index: number): string => {
  if (index > filled.value) return 'bg-sticker-track';
  return index === filled.value ? 'bg-sticker-mint' : 'bg-sticker-rose';
};
</script>

<template>
  <StickerFrame v-if="stream.state" class="h-14 w-80 gap-x-2.5 py-1 pr-3 pl-2">
    <LevelBadge :level="stream.state.lvl" :size="44" />
    <div class="flex flex-1 flex-col justify-center gap-y-1.5 pr-1">
      <div class="flex items-baseline justify-between text-xs font-semibold">
        <span class="text-sticker-muted tabular-nums">
          {{ formatXp(stream.state.newXp) }} / {{ formatXp(stream.state.maxXp) }} XP
        </span>
        <span class="text-sm font-bold text-sticker-mint tabular-nums">{{ Math.floor(percent) }}%</span>
      </div>
      <div class="flex h-2.5 w-full items-center gap-0.5">
        <div
          v-for="index in STREAM_XP_CELLS"
          :key="index"
          class="h-full flex-1 rounded-xs transition-colors duration-700 ease-out"
          :class="cellClass(index)"
        />
      </div>
    </div>
  </StickerFrame>
</template>
