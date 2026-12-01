<script setup lang="ts">
// Маленькая ёлочка в подвале: стоит на его верхней линии справа. Огоньки мерцают по очереди.
const BULBS = [
  { x: 14, y: 30, color: '#ef4444' },
  { x: 26, y: 24, color: '#fbbf24' },
  { x: 22, y: 38, color: '#38bdf8' },
  { x: 32, y: 36, color: '#ef4444' },
  { x: 17, y: 46, color: '#fbbf24' },
  { x: 40, y: 46, color: '#38bdf8' },
];
</script>

<template>
  <svg class="tree pointer-events-none absolute right-6 bottom-full" width="48" height="60" viewBox="0 0 54 68" aria-hidden="true">
    <rect x="23" y="56" width="8" height="10" rx="1.5" fill="#7c4a24" />
    <path d="M27 6 L44 28 H36 L48 46 H38 L52 58 H2 L16 46 H6 L18 28 H10 Z" fill="#15803d" />
    <path d="M27 6 L44 28 H36 L48 46 H38 L52 58 H27 Z" fill="#166534" opacity="0.55" />
    <polygon points="27,0 29.4,4.6 34.4,5.2 30.8,8.7 31.7,13.7 27,11.3 22.3,13.7 23.2,8.7 19.6,5.2 24.6,4.6" fill="#fbbf24" />
    <circle v-for="(bulb, index) in BULBS" :key="index" class="bulb" :cx="bulb.x + 4" :cy="bulb.y" r="2.2" :fill="bulb.color" :style="{ animationDelay: `${index * 0.45}s` }" />
  </svg>
</template>

<style scoped>
.bulb {
  animation: tree-twinkle 2.7s ease-in-out infinite;
}
@keyframes tree-twinkle {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bulb {
    animation: none;
  }
}
</style>
