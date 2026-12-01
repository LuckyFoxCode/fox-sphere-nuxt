<script setup lang="ts">
// Сердечки Валентина на сайте (полная тема): плывут вверх по экрану, клики не перехватывают.
// При «уменьшить анимацию» не показываются совсем.
const COLORS = ['#ec8aa8', '#f3b3c6', '#d96b8f'];
const HEARTS = Array.from({ length: 16 }, (_, index) => ({
  left: (index * 41) % 100,
  size: 12 + ((index * 5) % 4) * 5,
  duration: 12 + ((index * 3) % 8),
  delay: -((index * 5) % 19),
  drift: ((index % 5) - 2) * 14,
  color: COLORS[index % COLORS.length]!,
}));
</script>

<template>
  <div class="hearts pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
    <svg
      v-for="(heart, index) in HEARTS"
      :key="index"
      class="heart"
      viewBox="0 0 24 24"
      :style="{ left: `${heart.left}%`, width: `${heart.size}px`, height: `${heart.size}px`, color: heart.color, animationDuration: `${heart.duration}s`, animationDelay: `${heart.delay}s`, '--drift': `${heart.drift}px` }"
    >
      <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2 0 3.6 1.1 5.4 3.2 1.8-2.1 3.4-3.2 5.4-3.2 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
  </div>
</template>

<style scoped>
.heart {
  position: absolute;
  bottom: -30px;
  opacity: 0.7;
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
