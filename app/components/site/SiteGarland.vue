<script setup lang="ts">
// Гирлянда по нижней кромке шапки: провод провисает дугами, огоньки двух групп мигают по очереди.
// Рисуется повторяющимся узором на всю ширину, поэтому не зависит от размера экрана.
const COLORS = ['#ef4444', '#fbbf24', '#22c55e', '#38bdf8'];
const TILE = 256;
const ARC = TILE / COLORS.length;
// Огоньки через один относятся к одной группе: пока одна горит, вторая притушена
const bulbs = (group: number) =>
  COLORS.map((color, index) => ({ color, index, x: ARC * index + ARC / 2 })).filter((bulb) => bulb.index % 2 === group);
</script>

<template>
  <svg class="garland pointer-events-none absolute inset-x-0 top-full h-7 w-full" aria-hidden="true">
    <defs>
      <pattern id="garland-wire" :width="TILE" height="28" patternUnits="userSpaceOnUse">
        <path
          v-for="index in COLORS.length"
          :key="index"
          :d="`M${ARC * (index - 1)} 0 Q${ARC * (index - 0.5)} 22 ${ARC * index} 0`"
          fill="none"
          stroke="#166534"
          stroke-width="1.6"
        />
      </pattern>
      <pattern v-for="group in [0, 1]" :id="`garland-bulbs-${group}`" :key="group" :width="TILE" height="28" patternUnits="userSpaceOnUse">
        <g v-for="bulb in bulbs(group)" :key="bulb.x">
          <circle :cx="bulb.x" cy="14" r="8" :fill="bulb.color" opacity="0.28" />
          <circle :cx="bulb.x" cy="12.5" r="3.4" :fill="bulb.color" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="28" fill="url(#garland-wire)" />
    <rect class="garland-a" width="100%" height="28" fill="url(#garland-bulbs-0)" />
    <rect class="garland-b" width="100%" height="28" fill="url(#garland-bulbs-1)" />
  </svg>
</template>

<style scoped>
.garland-a {
  animation: garland-blink 2.4s ease-in-out infinite;
}
.garland-b {
  animation: garland-blink 2.4s ease-in-out infinite 1.2s;
}
@keyframes garland-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}
@media (prefers-reduced-motion: reduce) {
  .garland-a,
  .garland-b {
    animation: none;
  }
}
</style>
