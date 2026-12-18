<script setup lang="ts">
// Ёлочка в подвале сайта, такая же пышная и с такой же мигающей гирляндой, как на оверлее в полной теме
// (app/components/season/SeasonChristmas.vue), только без снежного холмика под ней. Стоит на верхней линии подвала справа.
// viewBox 120x160, ось ёлочки x = 60. Всё считается здесь, шаблон только рисует.
const TREE_AXIS = 60;
// Цвета LED: тёплый белый, красный, янтарь, зелёный, голубой, розовый
const LED = ['#fff2c4', '#ff6b7f', '#ffc247', '#6fe3a5', '#6cc4ff', '#ff8fd0'];
const tiers = [
  { apex: 20, base: 62, half: 27 },
  { apex: 42, base: 102, half: 39 },
  { apex: 68, base: 142, half: 53 },
].map((tier) => {
  const scallops = 4;
  const step = (tier.half * 2) / scallops;
  let edge = '';
  for (let i = 0; i < scallops; i++) {
    const x = TREE_AXIS + tier.half - step * i;
    edge += ` Q ${x - step / 2} ${tier.base + 11} ${x - step} ${tier.base}`;
  }
  const rightX = TREE_AXIS + tier.half;
  return {
    ...tier,
    body: `M${TREE_AXIS} ${tier.apex} L${rightX} ${tier.base}${edge} Z`,
    shade: `M${TREE_AXIS} ${tier.apex} L${rightX} ${tier.base}${edge.split(' Q ').slice(0, 3).map((q) => (q ? ` Q ${q}` : '')).join('')} L${TREE_AXIS} ${tier.base} Z`,
    edge: `M${rightX} ${tier.base}${edge}`,
  };
});

// Дуги гирлянды: y на ярусе, полуширина там, провисание
const swags = [
  { y: 49, half: 18, sag: 9 },
  { y: 84, half: 28, sag: 11 },
  { y: 90, half: 0, sag: 0 },
  { y: 122, half: 40, sag: 13 },
].filter((swag) => swag.half > 0);
const swagPath = (swag: { y: number; half: number; sag: number }) =>
  `M${TREE_AXIS - swag.half} ${swag.y} Q ${TREE_AXIS} ${swag.y + swag.sag * 2} ${TREE_AXIS + swag.half} ${swag.y}`;
const treeBulbs = swags.flatMap((swag, row) =>
  Array.from({ length: 7 }, (_, i) => {
    const t = (i + 0.5) / 7;
    return {
      x: TREE_AXIS - swag.half + swag.half * 2 * t,
      y: swag.y + swag.sag * 2 * 2 * t * (1 - t),
      color: LED[(row * 2 + i) % LED.length]!,
      phase: (row * 7 + i) % 3,
    };
  }),
);

// Пятиконечная звезда с центром в (0, 0)
const starPoints = (outer: number, inner: number): string =>
  Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${(Math.cos(angle) * radius).toFixed(1)},${(Math.sin(angle) * radius).toFixed(1)}`;
  }).join(' ');
const STAR = starPoints(11, 4.6);
</script>

<template>
  <svg class="tree pointer-events-none absolute right-6 bottom-full hidden translate-y-1 sm:block" width="66" height="88" viewBox="0 0 120 160" aria-hidden="true">
    <defs>
      <linearGradient id="tree-needles" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4fa88c" />
        <stop offset="1" stop-color="#1f6159" />
      </linearGradient>
      <radialGradient id="tree-halo">
        <stop offset="0" stop-color="#fff6c9" stop-opacity="0.9" />
        <stop offset="1" stop-color="#fff6c9" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- Ствол -->
    <rect x="53" y="140" width="14" height="12" rx="2" fill="#7b5b4d" />

    <!-- Ярусы снизу вверх: хвоя, тень справа, снежная кромка -->
    <g v-for="tier in [...tiers].reverse()" :key="tier.apex">
      <path :d="tier.body" fill="url(#tree-needles)" />
      <path :d="tier.shade" fill="#0d3a3a" fill-opacity="0.22" />
      <path :d="tier.edge" fill="none" stroke="#eaf6ff" stroke-opacity="0.8" stroke-width="2.4" stroke-linecap="round" />
    </g>

    <!-- LED-гирлянда: тонкий провод и круглые разноцветные огни со своим ореолом -->
    <path v-for="(swag, index) in swags" :key="`w${index}`" :d="swagPath(swag)" fill="none" stroke="#163f3a" stroke-opacity="0.9" stroke-width="1.4" stroke-linecap="round" />
    <g v-for="(bulb, index) in treeBulbs" :key="`t${index}`" class="bulb" :style="{ '--phase': bulb.phase }">
      <circle :cx="bulb.x" :cy="bulb.y" r="8" :fill="bulb.color" fill-opacity="0.28" />
      <circle :cx="bulb.x" :cy="bulb.y" r="4.2" :fill="bulb.color" fill-opacity="0.45" />
      <circle :cx="bulb.x" :cy="bulb.y" r="2.4" :fill="bulb.color" />
      <circle :cx="bulb.x - 0.7" :cy="bulb.y - 0.7" r="0.8" fill="#ffffff" fill-opacity="0.9" />
    </g>

    <!-- Звезда с мягким ореолом -->
    <circle cx="60" cy="14" r="17" fill="url(#tree-halo)" class="star" />
    <polygon :points="STAR" transform="translate(60 15) scale(1.15)" fill="#f6d98a" stroke="#fff3c4" stroke-width="1" stroke-linejoin="round" class="star" />
  </svg>
</template>

<style scoped>
/* Ёлочка светится мягким тёплым светом */
.tree {
  filter: drop-shadow(0 0 8px rgba(255, 220, 160, 0.3));
}
/* Огни: три группы по очереди разгораются и гаснут, как в полной теме оверлея */
.bulb {
  animation: bulb-glow 3s ease-in-out infinite;
  animation-delay: calc(3s * var(--phase) / -3);
}
@keyframes bulb-glow {
  0%,
  100% {
    opacity: 0.3;
  }
  40%,
  60% {
    opacity: 1;
  }
}
.star {
  animation: star-pulse 4s ease-in-out infinite;
}
@keyframes star-pulse {
  0%,
  100% {
    opacity: 0.75;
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
