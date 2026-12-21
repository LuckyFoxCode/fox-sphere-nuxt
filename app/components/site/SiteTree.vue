<script setup lang="ts">
// Ёлочка в подвале сайта в единой палитре с оверлеем Fox Glass (app/components/season/SeasonChristmas.vue):
// 4 яруса глубокой хвои со снежной кромкой, тонкая латунная мишура, мини-шарики и гранёная латунная звезда.
// Без снежного холмика: стоит ровно на верхней линии подвала справа.
const TREE_AXIS = 74;
const PINE_LIGHT = '#3b7a68';
const PINE_MID = '#245448';
const PINE_DARK = '#12302b';
const FROST = '#e6edf4';
const BRASS_MAIN = '#d4aa63';
const BRASS_SOFT = '#f0d7a6';
const TREE_LED = ['#f7ebd2', '#e6b566', '#d4626a', '#6db396', '#94b9d1'];

const tiers = [
  { apex: 26, base: 64, half: 25, scallops: 3 },
  { apex: 48, base: 98, half: 36, scallops: 4 },
  { apex: 76, base: 134, half: 48, scallops: 5 },
  { apex: 108, base: 170, half: 61, scallops: 6 },
].map((tier) => {
  const step = (tier.half * 2) / tier.scallops;
  let edge = '';
  for (let i = 0; i < tier.scallops; i++) {
    const x = TREE_AXIS + tier.half - step * i;
    edge += ` Q ${x - step / 2} ${tier.base + 9.5} ${x - step} ${tier.base}`;
  }
  const rightX = TREE_AXIS + tier.half;
  const rightHalfSteps = Math.floor(tier.scallops / 2);
  let shadeEdge = '';
  for (let i = 0; i < rightHalfSteps; i++) {
    const x = rightX - step * i;
    shadeEdge += ` Q ${x - step / 2} ${tier.base + 9.5} ${x - step} ${tier.base}`;
  }
  return {
    ...tier,
    body: `M${TREE_AXIS} ${tier.apex} L${rightX} ${tier.base}${edge} Z`,
    shade: `M${TREE_AXIS} ${tier.apex} L${rightX} ${tier.base}${shadeEdge} L${TREE_AXIS} ${tier.base} Z`,
    edge: `M${rightX} ${tier.base}${edge}`,
    lipHighlight: `M${TREE_AXIS - tier.half * 0.72} ${tier.base - 14} L${TREE_AXIS} ${tier.apex + 4}`,
  };
});

const swags = [
  { y: 54, half: 17, sag: 8, bulbs: 5 },
  { y: 86, half: 27, sag: 10, bulbs: 7 },
  { y: 120, half: 38, sag: 12, bulbs: 9 },
  { y: 154, half: 49, sag: 14, bulbs: 11 },
];

const swagPath = (swag: { y: number; half: number; sag: number }) =>
  `M${TREE_AXIS - swag.half} ${swag.y} Q ${TREE_AXIS} ${swag.y + swag.sag * 2} ${TREE_AXIS + swag.half} ${swag.y}`;

const treeBulbs = swags.flatMap((swag, row) =>
  Array.from({ length: swag.bulbs }, (_, i) => {
    const t = (i + 0.5) / swag.bulbs;
    return {
      x: TREE_AXIS - swag.half + swag.half * 2 * t,
      y: swag.y + swag.sag * 2 * 2 * t * (1 - t),
      color: TREE_LED[(row * 2 + i) % TREE_LED.length]!,
      phase: (row * 5 + i) % 4,
    };
  }),
);

const treeOrnaments = [
  { x: 64, y: 74, r: 4.2, color: '#cf5f67' },
  { x: 86, y: 78, r: 3.8, color: '#e6b566' },
  { x: 54, y: 108, r: 4.6, color: '#f2dfb6' },
  { x: 79, y: 104, r: 4.4, color: '#cf5f67' },
  { x: 96, y: 112, r: 4.0, color: '#94b9d1' },
  { x: 46, y: 142, r: 4.8, color: '#e6b566' },
  { x: 69, y: 138, r: 4.2, color: '#cf5f67' },
  { x: 89, y: 144, r: 4.8, color: '#f2dfb6' },
  { x: 109, y: 146, r: 4.0, color: '#cf5f67' },
];

const buildStarPath = (outer: number, mid: number, inner: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const r = i % 4 === 0 ? outer : i % 2 === 0 ? mid : inner;
    const angle = (Math.PI / 8) * i - Math.PI / 2;
    return `${(Math.cos(angle) * r).toFixed(1)},${(Math.sin(angle) * r).toFixed(1)}`;
  }).join(' ');
const TREE_STAR = buildStarPath(16, 9.2, 4.1);
</script>

<template>
  <svg
    class="tree pointer-events-none absolute right-6 bottom-full hidden translate-y-1 sm:block"
    width="76"
    height="100"
    viewBox="0 0 148 186"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="site-tree-needles" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="PINE_LIGHT" />
        <stop offset="52%" :stop-color="PINE_MID" />
        <stop offset="100%" :stop-color="PINE_DARK" />
      </linearGradient>
      <radialGradient id="site-tree-halo">
        <stop offset="0%" stop-color="#fae4b4" stop-opacity="0.72" />
        <stop offset="48%" stop-color="#e6b566" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#e6b566" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="site-tree-trunk" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#2e2119" />
        <stop offset="45%" stop-color="#5c4234" />
        <stop offset="100%" stop-color="#281c15" />
      </linearGradient>
      <linearGradient id="site-tree-star" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fff4d1" />
        <stop offset="55%" stop-color="#e6b566" />
        <stop offset="100%" stop-color="#9e7230" />
      </linearGradient>
    </defs>

    <!-- Ствол -->
    <rect x="66" y="168" width="16" height="16" rx="2" fill="url(#site-tree-trunk)" />

    <!-- Четыре яруса хвои снизу вверх: градиент, тень справа, снежная кромка -->
    <g v-for="tier in [...tiers].reverse()" :key="tier.apex">
      <path :d="tier.body" fill="url(#site-tree-needles)" />
      <path :d="tier.shade" fill="#071a18" fill-opacity="0.28" />
      <path :d="tier.lipHighlight" stroke="#6aa692" stroke-opacity="0.25" stroke-width="2" stroke-linecap="round" />
      <path :d="tier.edge" fill="none" stroke="#000000" stroke-opacity="0.24" stroke-width="3.4" stroke-linecap="round" transform="translate(0 1.4)" />
      <path :d="tier.edge" fill="none" :stroke="FROST" stroke-opacity="0.88" stroke-width="2.4" stroke-linecap="round" />
    </g>

    <!-- Тонкая бронзовая нить и золотистая мишура -->
    <path
      v-for="(swag, index) in swags"
      :key="`w${index}`"
      :d="swagPath(swag)"
      fill="none"
      stroke="#0e2924"
      stroke-opacity="0.92"
      stroke-width="1.6"
      stroke-linecap="round"
    />
    <path
      v-for="(swag, index) in swags"
      :key="`t${index}`"
      :d="swagPath(swag)"
      fill="none"
      :stroke="BRASS_MAIN"
      stroke-opacity="0.4"
      stroke-width="0.9"
      stroke-dasharray="2 3"
      stroke-linecap="round"
    />

    <!-- Мини-шарики -->
    <g v-for="(orb, index) in treeOrnaments" :key="`o${index}`">
      <circle :cx="orb.x" :cy="orb.y" :r="orb.r" :fill="orb.color" />
      <circle :cx="orb.x - orb.r * 0.3" :cy="orb.y - orb.r * 0.3" :r="orb.r * 0.3" fill="#ffffff" fill-opacity="0.52" />
    </g>

    <!-- Огни ёлочки -->
    <g v-for="(bulb, index) in treeBulbs" :key="`b${index}`" class="bulb" :style="{ '--phase': bulb.phase }">
      <circle :cx="bulb.x" :cy="bulb.y" r="7.5" :fill="bulb.color" fill-opacity="0.18" />
      <circle :cx="bulb.x" :cy="bulb.y" r="3.4" :fill="bulb.color" fill-opacity="0.42" />
      <circle :cx="bulb.x" :cy="bulb.y" r="2.1" :fill="bulb.color" />
      <circle :cx="bulb.x - 0.6" :cy="bulb.y - 0.6" r="0.7" fill="#fffaf0" fill-opacity="0.9" />
    </g>

    <!-- Гранёная латунная звезда -->
    <circle cx="74" cy="20" r="21" fill="url(#site-tree-halo)" class="star" />
    <polygon
      :points="TREE_STAR"
      transform="translate(74 20)"
      fill="url(#site-tree-star)"
      :stroke="BRASS_SOFT"
      stroke-opacity="0.7"
      stroke-width="0.7"
      stroke-linejoin="round"
      class="star"
    />
    <circle cx="74" cy="20" r="2.6" fill="#fff9e8" opacity="0.9" />
  </svg>
</template>

<style scoped>
.tree {
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35));
}
.bulb {
  animation: bulb-glow 3.8s ease-in-out infinite;
  animation-delay: calc(3.8s * var(--phase) / -4);
}
@keyframes bulb-glow {
  0%,
  100% {
    opacity: 0.4;
  }
  42%,
  58% {
    opacity: 1;
  }
}
.star {
  animation: star-pulse 4.4s ease-in-out infinite;
}
@keyframes star-pulse {
  0%,
  100% {
    opacity: 0.78;
  }
  50% {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bulb,
  .star {
    animation: none;
  }
}
</style>
