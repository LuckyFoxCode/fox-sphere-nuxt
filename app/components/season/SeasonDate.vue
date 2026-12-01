<script setup lang="ts">
// Личная дата канала на оверлее: наклейка под шапкой по центру, в полной теме ещё конфетти у боковых краёв.
// Текст английский, как плашки других виджетов. Слой не ловит клики.
import { affiliateYears } from '#shared/channelDates';
import type { SeasonIntensity } from '#shared/seasons';

const props = defineProps<{ id: 'affiliate' | 'birthday'; intensity: SeasonIntensity }>();
const full = computed(() => props.intensity === 'full');

const years = affiliateYears(new Date());
const content = computed(() =>
  props.id === 'affiliate'
    ? { icon: 'i-lucide-party-popper', title: `${years} ${years === 1 ? 'YEAR' : 'YEARS'} AS TWITCH AFFILIATE`, sub: 'Thank you for being here' }
    : { icon: 'i-lucide-cake', title: 'HAPPY BIRTHDAY, LUCKYFOXCODE!', sub: 'October 18' },
);

// Конфетти: цвета токенов наклеек, положение и задержки заданы заранее, чтобы кадр не прыгал при перерисовке
const COLORS = ['#ec8aa8', '#8fd6c0', '#f6d98a', '#a9c6f5'];
const pieces = Array.from({ length: 28 }, (_, index) => {
  const left = index % 2 === 0;
  return {
    id: index,
    side: left ? `${(index * 7) % 9 + 1}%` : undefined,
    sideRight: left ? undefined : `${(index * 5) % 9 + 1}%`,
    color: COLORS[index % COLORS.length]!,
    delay: `${(index * 0.37) % 6}s`,
    duration: `${7 + (index % 5)}s`,
    size: `${6 + (index % 3) * 2}px`,
  };
});
</script>

<template>
  <div v-if="id !== 'affiliate' || years >= 1" class="season-date pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <template v-if="full">
      <span
        v-for="piece in pieces"
        :key="piece.id"
        class="confetti absolute top-0 block rounded-[2px]"
        :style="{ left: piece.side, right: piece.sideRight, background: piece.color, width: piece.size, height: piece.size, animationDelay: piece.delay, animationDuration: piece.duration }"
      />
    </template>
    <StickerFrame class="absolute top-[84px] left-1/2 -translate-x-1/2 gap-3 px-5 py-3">
      <UIcon :name="content.icon" class="size-8 shrink-0 text-sticker-rose" />
      <div class="flex flex-col leading-tight">
        <span class="text-lg font-bold tracking-wide whitespace-nowrap">{{ content.title }}</span>
        <span class="text-sm text-sticker-muted">{{ content.sub }}</span>
      </div>
    </StickerFrame>
  </div>
</template>

<style scoped>
.confetti {
  animation-name: confetti-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  opacity: 0;
}
@keyframes confetti-fall {
  0% {
    transform: translateY(-20px) rotate(0deg);
    opacity: 0;
  }
  10% {
    opacity: 0.9;
  }
  90% {
    opacity: 0.9;
  }
  100% {
    transform: translateY(1100px) rotate(540deg);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .confetti {
    animation: none;
  }
}
</style>
