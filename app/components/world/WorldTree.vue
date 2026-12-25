<script setup lang="ts">
// Сезонное дерево в правом нижнем углу (176×196, та же позиция, что и у новогодней ёлки).
// При активном Рождестве это дерево скрывается — его место занимает нарядная ёлка с подарками.
import type { WorldSeason } from '#shared/world';

const props = defineProps<{
  season: WorldSeason;
  full: boolean;
}>();

// Зимняя ель/сосна (4 яруса с заснеженными фестонами, без гирлянды и игрушек)
const TREE_AXIS = 88;
const winterTiers = [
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

// Весенние соцветия на кроне
const springBlossoms = computed(() => {
  const base = [
    { x: 64, y: 66, r: 6.5, color: '#f6d5dc' },
    { x: 96, y: 54, r: 7.2, color: '#fbe6ea' },
    { x: 118, y: 80, r: 6.2, color: '#efb8c6' },
    { x: 54, y: 98, r: 6.8, color: '#fbe6ea' },
    { x: 86, y: 92, r: 7.4, color: '#f6d5dc' },
    { x: 112, y: 110, r: 5.8, color: '#fbe6ea' },
    { x: 70, y: 116, r: 5.5, color: '#efb8c6' },
  ];
  if (!props.full) return base;
  return [
    ...base,
    { x: 78, y: 46, r: 5.4, color: '#fff0f3' },
    { x: 126, y: 96, r: 5.2, color: '#f6d5dc' },
    { x: 46, y: 84, r: 5.0, color: '#efb8c6' },
    { x: 98, y: 74, r: 4.8, color: '#fff0f3' },
    { x: 62, y: 82, r: 4.5, color: '#fff0f3' },
  ];
});

// Осенние опавшие листья у подножия клёна
const autumnGroundLeaves = [
  { x: 48, y: 180, rx: 6, ry: 3, rot: -14, color: '#d49a4c' },
  { x: 66, y: 183, rx: 5.5, ry: 2.8, rot: 12, color: '#b85c2d' },
  { x: 108, y: 182, rx: 6.5, ry: 3.1, rot: -8, color: '#e0b265' },
  { x: 126, y: 179, rx: 5, ry: 2.6, rot: 22, color: '#9e4226' },
];

// Летние цветочки у подножия
const summerBaseFlowers = [
  { x: 52, y: 179, color: '#f2dfb6' },
  { x: 64, y: 182, color: '#9cc4e4' },
  { x: 112, y: 181, color: '#f2dfb6' },
  { x: 124, y: 178, color: '#e8b96a' },
];
</script>

<template>
  <svg
    class="world-tree absolute right-2 bottom-1"
    width="176"
    height="196"
    viewBox="0 0 176 196"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="wt-trunk" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#261b15" />
        <stop offset="45%" stop-color="#523b2e" />
        <stop offset="100%" stop-color="#221812" />
      </linearGradient>

      <!-- Зима -->
      <linearGradient id="wt-winter-needles" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3b7a68" />
        <stop offset="52%" stop-color="#245448" />
        <stop offset="100%" stop-color="#12302b" />
      </linearGradient>
      <linearGradient id="wt-winter-snow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f2f6fa" />
        <stop offset="100%" stop-color="#b9c8d6" />
      </linearGradient>

      <!-- Весна -->
      <radialGradient id="wt-spring-leaf" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#3f8266" />
        <stop offset="58%" stop-color="#235743" />
        <stop offset="100%" stop-color="#123328" />
      </radialGradient>

      <!-- Лето -->
      <radialGradient id="wt-summer-leaf" cx="34%" cy="26%" r="74%">
        <stop offset="0%" stop-color="#3b7d54" />
        <stop offset="55%" stop-color="#215438" />
        <stop offset="100%" stop-color="#102e1f" />
      </radialGradient>

      <!-- Осень -->
      <radialGradient id="wt-autumn-gold" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#e8bd70" />
        <stop offset="52%" stop-color="#c47835" />
        <stop offset="100%" stop-color="#7a351c" />
      </radialGradient>
      <radialGradient id="wt-autumn-russet" cx="38%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#d48342" />
        <stop offset="58%" stop-color="#9e4324" />
        <stop offset="100%" stop-color="#5c2114" />
      </radialGradient>
    </defs>

    <!-- ЗИМА: стилизованная заснеженная ель/сосна -->
    <template v-if="season === 'winter'">
      <ellipse cx="88" cy="186" rx="64" ry="7.5" fill="#000000" fill-opacity="0.42" />
      <ellipse cx="88" cy="183" rx="60" ry="6.5" fill="url(#wt-winter-snow)" fill-opacity="0.9" />
      <rect x="80" y="168" width="16" height="15" rx="2" fill="url(#wt-trunk)" />

      <g v-for="tier in [...winterTiers].reverse()" :key="tier.apex">
        <path :d="tier.body" fill="url(#wt-winter-needles)" />
        <path :d="tier.shade" fill="#071a18" fill-opacity="0.28" />
        <path :d="tier.lipHighlight" stroke="#6aa692" stroke-opacity="0.25" stroke-width="2" stroke-linecap="round" />
        <path
          :d="tier.edge"
          fill="none"
          stroke="#000000"
          stroke-opacity="0.22"
          stroke-width="3.4"
          stroke-linecap="round"
          transform="translate(0 1.4)"
        />
        <path :d="tier.edge" fill="none" stroke="#e6edf4" stroke-opacity="0.88" stroke-width="2.4" stroke-linecap="round" />
      </g>

      <!-- Мягкая снежная шапочка на макушке -->
      <path d="M82 34 Q 88 22 94 34 Q 88 37 82 34 Z" fill="#eef5fb" fill-opacity="0.9" />
    </template>

    <!-- ВЕСНА: цветущее дерево с мягкой тёмно-изумрудной кроной и нежными соцветиями -->
    <template v-else-if="season === 'spring'">
      <ellipse cx="88" cy="186" rx="58" ry="7" fill="#000000" fill-opacity="0.4" />
      <!-- Ствол и ветви -->
      <path
        d="M82 183 C83 160 83 136 81 112 L94 112 C92 136 93 160 95 183 Z"
        fill="url(#wt-trunk)"
      />
      <path d="M86 124 Q 70 108 58 96" stroke="#3c2a21" stroke-width="4.5" fill="none" stroke-linecap="round" />
      <path d="M89 120 Q 106 104 118 92" stroke="#3c2a21" stroke-width="4.2" fill="none" stroke-linecap="round" />

      <!-- Крона -->
      <g class="canopy-sway">
        <circle cx="56" cy="96" r="28" fill="url(#wt-spring-leaf)" />
        <circle cx="120" cy="96" r="27" fill="url(#wt-spring-leaf)" />
        <circle cx="74" cy="64" r="30" fill="url(#wt-spring-leaf)" />
        <circle cx="106" cy="68" r="28" fill="url(#wt-spring-leaf)" />
        <circle cx="88" cy="88" r="34" fill="url(#wt-spring-leaf)" />
        <!-- Мягкая тень справа для объёма -->
        <path d="M90 42 A 48 48 0 0 1 132 114 A 40 40 0 0 1 88 122 Z" fill="#091d16" fill-opacity="0.22" />

        <!-- Нежные весенние соцветия -->
        <g v-for="(blossom, idx) in springBlossoms" :key="`bl${idx}`">
          <circle :cx="blossom.x" :cy="blossom.y" :r="blossom.r" :fill="blossom.color" fill-opacity="0.88" />
          <circle :cx="blossom.x - blossom.r * 0.35" :cy="blossom.y - blossom.r * 0.25" :r="blossom.r * 0.48" fill="#ffffff" fill-opacity="0.52" />
          <circle :cx="blossom.x + blossom.r * 0.2" :cy="blossom.y + blossom.r * 0.15" :r="1.3" fill="#e6b566" />
        </g>
      </g>

      <!-- Небольшие кустики у основания -->
      <path d="M44 184 Q 54 168 68 184 Z" fill="#1d4d3a" />
      <path d="M106 184 Q 119 169 132 184 Z" fill="#1a4534" />
      <circle v-if="full" cx="56" cy="177" r="2" fill="#f6d5dc" />
      <circle v-if="full" cx="120" cy="178" r="2" fill="#fbe6ea" />
    </template>

    <!-- ЛЕТО: пышная глубокая зелёная крона и аккуратные полевые цветы у корней -->
    <template v-else-if="season === 'summer'">
      <ellipse cx="88" cy="186" rx="60" ry="7" fill="#000000" fill-opacity="0.42" />
      <path
        d="M80 183 C82 158 82 134 80 110 L96 110 C94 134 95 158 97 183 Z"
        fill="url(#wt-trunk)"
      />
      <path d="M85 122 Q 66 104 54 92" stroke="#3c2a21" stroke-width="5" fill="none" stroke-linecap="round" />
      <path d="M91 118 Q 110 100 122 90" stroke="#3c2a21" stroke-width="4.6" fill="none" stroke-linecap="round" />

      <g class="canopy-sway">
        <circle cx="52" cy="96" r="31" fill="url(#wt-summer-leaf)" />
        <circle cx="124" cy="96" r="30" fill="url(#wt-summer-leaf)" />
        <circle cx="68" cy="60" r="32" fill="url(#wt-summer-leaf)" />
        <circle cx="108" cy="62" r="31" fill="url(#wt-summer-leaf)" />
        <circle cx="88" cy="46" r="26" fill="url(#wt-summer-leaf)" />
        <circle cx="88" cy="86" r="37" fill="url(#wt-summer-leaf)" />
        <!-- Тёплые блики на листве -->
        <ellipse cx="68" cy="54" rx="14" ry="8" fill="#63a877" fill-opacity="0.22" transform="rotate(-18 68 54)" />
        <ellipse cx="96" cy="70" rx="16" ry="9" fill="#5aa16f" fill-opacity="0.16" transform="rotate(-12 96 70)" />
        <path d="M92 36 A 54 54 0 0 1 138 118 A 42 42 0 0 1 88 124 Z" fill="#071a11" fill-opacity="0.24" />
      </g>

      <!-- Травяные кустики и мелкие полевые цветочки -->
      <path d="M40 184 Q 54 166 70 184 Z" fill="#1b4d33" />
      <path d="M104 184 Q 120 166 136 184 Z" fill="#17422b" />
      <template v-if="full">
        <g v-for="(flower, idx) in summerBaseFlowers" :key="`sf${idx}`">
          <circle :cx="flower.x" :cy="flower.y" r="2.3" :fill="flower.color" />
          <circle :cx="flower.x" :cy="flower.y" r="0.9" fill="#e6b566" />
        </g>
      </template>
    </template>

    <!-- ОСЕНЬ: золотисто-рыжий клён в латунно-медной палитре Fox Glass -->
    <template v-else>
      <ellipse cx="88" cy="186" rx="60" ry="7" fill="#000000" fill-opacity="0.42" />
      <path
        d="M81 183 C83 158 83 134 81 110 L95 110 C93 134 94 158 96 183 Z"
        fill="url(#wt-trunk)"
      />
      <path d="M86 122 Q 68 106 56 94" stroke="#3c2a21" stroke-width="4.6" fill="none" stroke-linecap="round" />
      <path d="M90 118 Q 108 102 120 90" stroke="#3c2a21" stroke-width="4.4" fill="none" stroke-linecap="round" />

      <g class="canopy-sway">
        <circle cx="54" cy="96" r="29" fill="url(#wt-autumn-russet)" />
        <circle cx="122" cy="96" r="28" fill="url(#wt-autumn-russet)" />
        <circle cx="72" cy="60" r="30" fill="url(#wt-autumn-gold)" />
        <circle cx="108" cy="64" r="28" fill="url(#wt-autumn-russet)" />
        <circle cx="88" cy="48" r="24" fill="url(#wt-autumn-gold)" />
        <circle cx="88" cy="86" r="34" fill="url(#wt-autumn-gold)" />
        <!-- Латунные блики и тень -->
        <ellipse cx="70" cy="54" rx="13" ry="7" fill="#f5d593" fill-opacity="0.28" transform="rotate(-16 70 54)" />
        <ellipse cx="102" cy="84" rx="14" ry="8" fill="#f0c36e" fill-opacity="0.18" transform="rotate(14 102 84)" />
        <path d="M92 38 A 50 50 0 0 1 136 116 A 40 40 0 0 1 88 122 Z" fill="#2b0e08" fill-opacity="0.24" />
      </g>

      <!-- Опавшие листья у корней -->
      <ellipse
        v-for="(leaf, idx) in autumnGroundLeaves"
        :key="`al${idx}`"
        :cx="leaf.x"
        :cy="leaf.y"
        :rx="leaf.rx"
        :ry="leaf.ry"
        :fill="leaf.color"
        :transform="`rotate(${leaf.rot} ${leaf.x} ${leaf.y})`"
      />
    </template>
  </svg>
</template>

<style scoped>
.world-tree {
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.42));
}
.canopy-sway {
  transform-origin: 88px 120px;
  animation: canopy-breeze 7.5s ease-in-out infinite alternate;
}
@keyframes canopy-breeze {
  from {
    transform: rotate(-0.9deg);
  }
  to {
    transform: rotate(0.9deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .canopy-sway {
    animation: none;
  }
}
</style>
