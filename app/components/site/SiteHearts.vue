<script setup lang="ts">
// Сердечки Валентина на сайте (полная тема) в палитре Fox Glass:
// бархатно-гранатовые, пыльно-розовые, шампанские и латунные — смесь залитых и контурных.
// При «уменьшить анимацию» не показываются совсем.
const COLORS = ['#c96f85', '#a84a62', '#dba0ad', '#f0d7a8', '#e6b566'] as const;
const HEART_PATH =
  'M12 20.6s-7.2-4.4-9.2-9C1 8.1 3.1 4.6 6.6 4.6c1.9 0 3.5 1.1 5.4 3.1 1.9-2 3.5-3.1 5.4-3.1 3.5 0 5.6 3.5 3.8 7-2 4.6-9.2 9-9.2 9z';

const HEARTS = Array.from({ length: 18 }, (_, index) => ({
  left: (index * 41) % 100,
  size: 12 + ((index * 5) % 4) * 5,
  outline: index % 4 === 2,
  duration: 12 + ((index * 3) % 8),
  delay: -((index * 5) % 19),
  drift: ((index % 5) - 2) * 16,
  color: COLORS[index % COLORS.length]!,
}));
</script>

<template>
  <div class="hearts pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <svg
      v-for="(heart, index) in HEARTS"
      :key="index"
      class="heart"
      viewBox="0 0 24 24"
      :style="{
        left: `${heart.left}%`,
        width: `${heart.size}px`,
        height: `${heart.size}px`,
        color: heart.color,
        animationDuration: `${heart.duration}s`,
        animationDelay: `${heart.delay}s`,
        '--drift': `${heart.drift}px`,
      }"
    >
      <path
        v-if="heart.outline"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
        stroke-linejoin="round"
        :d="HEART_PATH"
      />
      <path v-else fill="currentColor" :d="HEART_PATH" />
    </svg>
  </div>
</template>

<style scoped>
.heart {
  position: absolute;
  bottom: -30px;
  opacity: 0.62;
  animation: heart-up linear infinite;
}
@keyframes heart-up {
  to {
    transform: translate3d(var(--drift), -110vh, 0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hearts {
    display: none;
  }
}
</style>
