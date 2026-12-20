<script setup lang="ts">
// Конфетти личных дат на сайте (день рождения, годовщина) в палитре Fox Glass:
// фольгированные ленточки, ромбы и квадратики (латунь, шампань, гранат, морозный сапфир).
// В лёгкой теме их меньше; при «уменьшить анимацию» не показываются.
const props = defineProps<{ full: boolean }>();
const COLORS = ['#e6b566', '#f7e3bd', '#c95d63', '#8cb4cf', '#c49548'] as const;

const pieces = computed(() =>
  Array.from({ length: props.full ? 32 : 14 }, (_, index) => {
    const isRibbon = index % 3 === 0;
    const isDiamond = index % 3 === 1;
    const base = 6 + ((index * 3) % 3) * 2;
    return {
      left: (index * 37) % 100,
      width: isRibbon ? Math.round(base * 0.6) : base,
      height: isRibbon ? Math.round(base * 1.9) : base,
      diamond: isDiamond,
      duration: 9.5 + ((index * 5) % 7),
      delay: -((index * 7) % 15),
      drift: ((index % 5) - 2) * 18,
      color: COLORS[index % COLORS.length]!,
    };
  }),
);
</script>

<template>
  <div class="confetti pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <span
      v-for="(piece, index) in pieces"
      :key="index"
      class="piece"
      :class="piece.diamond ? 'rotate-45 rounded-[1px]' : 'rounded-[1.5px]'"
      :style="{
        left: `${piece.left}%`,
        width: `${piece.width}px`,
        height: `${piece.height}px`,
        background: piece.color,
        animationDuration: `${piece.duration}s`,
        animationDelay: `${piece.delay}s`,
        '--drift': `${piece.drift}px`,
      }"
    />
  </div>
</template>

<style scoped>
.piece {
  position: absolute;
  top: -16px;
  opacity: 0.78;
  animation: confetti-drop linear infinite;
}
@keyframes confetti-drop {
  to {
    transform: translate3d(var(--drift), 105vh, 0) rotate3d(1, 0.7, 0.2, 540deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .confetti {
    display: none;
  }
}
</style>
