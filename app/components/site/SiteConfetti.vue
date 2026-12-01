<script setup lang="ts">
// Конфетти личных дат на сайте (день рождения, годовщина): цветные кусочки падают по экрану, клики не перехватывают.
// В лёгкой теме их меньше; при «уменьшить анимацию» не показываются.
const props = defineProps<{ full: boolean }>();
const COLORS = ['#ec8aa8', '#8fd6c0', '#f6d98a', '#a9c6f5'];
const pieces = computed(() =>
  Array.from({ length: props.full ? 30 : 14 }, (_, index) => ({
    left: (index * 37) % 100,
    size: 6 + ((index * 3) % 3) * 2,
    duration: 9 + ((index * 5) % 7),
    delay: -((index * 7) % 15),
    drift: ((index % 5) - 2) * 18,
    color: COLORS[index % COLORS.length]!,
  })),
);
</script>

<template>
  <div class="confetti pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
    <span
      v-for="(piece, index) in pieces"
      :key="index"
      class="piece"
      :style="{ left: `${piece.left}%`, width: `${piece.size}px`, height: `${piece.size}px`, background: piece.color, animationDuration: `${piece.duration}s`, animationDelay: `${piece.delay}s`, '--drift': `${piece.drift}px` }"
    />
  </div>
</template>

<style scoped>
.piece {
  position: absolute;
  top: -12px;
  border-radius: 2px;
  opacity: 0.85;
  animation: confetti-drop linear infinite;
}
@keyframes confetti-drop {
  to {
    transform: translate3d(var(--drift), 105vh, 0) rotate(540deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .confetti {
    display: none;
  }
}
</style>
