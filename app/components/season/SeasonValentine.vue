<script setup lang="ts">
// День святого Валентина на оверлее: плашка под шапкой и розовые сердечки, плывущие вверх по боковым краям.
// В полной теме сердечек больше. Слой не ловит клики; у «уменьшить анимацию» сердечки не движутся.
import type { SeasonIntensity } from '#shared/seasons';

const props = defineProps<{ intensity: SeasonIntensity }>();
const COLORS = ['#ec8aa8', '#f3b3c6', '#d96b8f', '#f6d98a'];
const hearts = computed(() =>
  Array.from({ length: props.intensity === 'full' ? 26 : 10 }, (_, index) => {
    const left = index % 2 === 0;
    const edge = `${((index * 7) % 9) + 1}%`;
    return {
      id: index,
      left: left ? edge : undefined,
      right: left ? undefined : edge,
      color: COLORS[index % COLORS.length]!,
      size: `${14 + (index % 4) * 6}px`,
      delay: `${-((index * 0.83) % 9)}s`,
      duration: `${9 + (index % 5) * 1.5}s`,
      drift: `${((index % 5) - 2) * 12}px`,
    };
  }),
);
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <svg
      v-for="heart in hearts"
      :key="heart.id"
      class="heart absolute bottom-0"
      viewBox="0 0 24 24"
      :style="{ left: heart.left, right: heart.right, width: heart.size, height: heart.size, color: heart.color, animationDelay: heart.delay, animationDuration: heart.duration, '--drift': heart.drift }"
    >
      <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2 0 3.6 1.1 5.4 3.2 1.8-2.1 3.4-3.2 5.4-3.2 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
    <StickerFrame class="absolute top-[84px] left-1/2 -translate-x-1/2 gap-3 px-5 py-3">
      <UIcon name="i-lucide-heart" class="size-8 shrink-0 text-sticker-rose" />
      <div class="flex flex-col leading-tight">
        <span class="text-lg font-bold tracking-wide whitespace-nowrap">HAPPY VALENTINE’S DAY!</span>
        <span class="text-sm text-sticker-muted">Send some love to chat</span>
      </div>
    </StickerFrame>
  </div>
</template>

<style scoped>
.heart {
  opacity: 0;
  animation: heart-rise linear infinite;
}
@keyframes heart-rise {
  0% {
    transform: translate3d(0, 20px, 0) scale(0.8);
    opacity: 0;
  }
  15% {
    opacity: 0.85;
  }
  85% {
    opacity: 0.85;
  }
  100% {
    transform: translate3d(var(--drift), -1000px, 0) scale(1.1);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .heart {
    animation: none;
    opacity: 0.6;
  }
}
</style>
