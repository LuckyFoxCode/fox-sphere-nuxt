<script setup lang="ts">
// Гирлянда по нижней кромке шапки сайта в единой палитре с оверлеем Fox Glass:
// тёмно-бронзовый провод, латунные цоколи и мягкие тёплые лампочки (шампанское, латунь, гранат, морозный сапфир).
// Рисуется повторяющимся узором на всю ширину экрана.
const BULBS = [
  { core: '#fff7e3', mid: '#f2dfb6', edge: '#b59258' }, // шампанское
  { core: '#ffe8b8', mid: '#e6b566', edge: '#996d2b' }, // латунь
  { core: '#ffd0d4', mid: '#cf5f67', edge: '#7d2a33' }, // глубокий гранат
  { core: '#e6f3fa', mid: '#94b9d1', edge: '#466882' }, // морозный сапфир
] as const;

const TILE = 256;
const ARC = TILE / BULBS.length;

const bulbs = (group: number) =>
  BULBS.map((tone, index) => ({ tone, index, x: ARC * index + ARC / 2 })).filter((bulb) => bulb.index % 2 === group);
</script>

<template>
  <svg class="garland pointer-events-none absolute inset-x-0 top-full h-8 w-full" aria-hidden="true">
    <defs>
      <radialGradient
        v-for="(tone, idx) in BULBS"
        :id="`site-bulb-${idx}`"
        :key="`sb-${idx}`"
        cx="38%"
        cy="32%"
        r="68%"
      >
        <stop offset="0%" :stop-color="tone.core" />
        <stop offset="50%" :stop-color="tone.mid" />
        <stop offset="100%" :stop-color="tone.edge" />
      </radialGradient>
      <linearGradient id="site-garland-brass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#8c6831" />
        <stop offset="50%" stop-color="#f0d7a6" />
        <stop offset="100%" stop-color="#8c6831" />
      </linearGradient>
      <pattern id="site-garland-wire" :width="TILE" height="32" patternUnits="userSpaceOnUse">
        <path
          v-for="index in BULBS.length"
          :key="`ws-${index}`"
          :d="`M${ARC * (index - 1)} 1 Q${ARC * (index - 0.5)} 22 ${ARC * index} 1`"
          fill="none"
          stroke="#000000"
          stroke-opacity="0.32"
          stroke-width="2.4"
          transform="translate(0 1)"
        />
        <path
          v-for="index in BULBS.length"
          :key="`w-${index}`"
          :d="`M${ARC * (index - 1)} 1 Q${ARC * (index - 0.5)} 22 ${ARC * index} 1`"
          fill="none"
          stroke="#3e352c"
          stroke-width="1.8"
        />
        <path
          v-for="index in BULBS.length"
          :key="`wh-${index}`"
          :d="`M${ARC * (index - 1)} 1 Q${ARC * (index - 0.5)} 22 ${ARC * index} 1`"
          fill="none"
          stroke="#8a7254"
          stroke-opacity="0.55"
          stroke-width="0.7"
        />
      </pattern>
      <pattern
        v-for="group in [0, 1]"
        :id="`site-garland-bulbs-${group}`"
        :key="group"
        :width="TILE"
        height="32"
        patternUnits="userSpaceOnUse"
      >
        <g v-for="bulb in bulbs(group)" :key="bulb.x">
          <circle :cx="bulb.x" cy="18" r="9.5" :fill="bulb.tone.mid" opacity="0.22" />
          <rect :x="bulb.x - 2" y="9.5" width="4" height="3.8" rx="0.8" fill="url(#site-garland-brass)" />
          <ellipse :cx="bulb.x" cy="17.5" rx="3.4" ry="5" :fill="`url(#site-bulb-${bulb.index})`" />
          <ellipse :cx="bulb.x - 1" cy="15.8" rx="0.9" ry="1.4" fill="#ffffff" fill-opacity="0.48" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="32" fill="url(#site-garland-wire)" />
    <rect class="garland-a" width="100%" height="32" fill="url(#site-garland-bulbs-0)" />
    <rect class="garland-b" width="100%" height="32" fill="url(#site-garland-bulbs-1)" />
  </svg>
</template>

<style scoped>
.garland-a {
  animation: garland-blink 3.4s ease-in-out infinite;
}
.garland-b {
  animation: garland-blink 3.4s ease-in-out infinite 1.7s;
}
@keyframes garland-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.42;
  }
}
@media (prefers-reduced-motion: reduce) {
  .garland-a,
  .garland-b {
    animation: none;
  }
}
</style>
