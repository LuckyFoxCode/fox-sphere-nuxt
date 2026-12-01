<script setup lang="ts">
// Лёгкий снег на весь экран: несколько десятков хлопьев на чистом CSS, клики не перехватывает.
// У людей с включённым «уменьшить анимацию» снег не показывается совсем.
const FLAKES = Array.from({ length: 22 }, (_, index) => ({
  left: (index * 37) % 100,
  size: 3 + ((index * 7) % 4),
  duration: 11 + ((index * 5) % 9),
  delay: -((index * 3) % 17),
  drift: ((index % 5) - 2) * 14,
}));
</script>

<template>
  <div class="snow pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
    <span
      v-for="(flake, index) in FLAKES"
      :key="index"
      class="flake"
      :style="{ left: `${flake.left}%`, width: `${flake.size}px`, height: `${flake.size}px`, animationDuration: `${flake.duration}s`, animationDelay: `${flake.delay}s`, '--drift': `${flake.drift}px` }"
    />
  </div>
</template>

<style scoped>
.flake {
  position: absolute;
  top: -10px;
  border-radius: 9999px;
  background: #f2ecf6;
  opacity: 0.75;
  animation: snow-fall linear infinite;
}
@keyframes snow-fall {
  to {
    transform: translate3d(var(--drift), 105vh, 0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .snow {
    display: none;
  }
}
</style>
