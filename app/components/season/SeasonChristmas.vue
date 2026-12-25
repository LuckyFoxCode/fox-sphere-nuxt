<script setup lang="ts">
// Рождество и Новый год в стиле Fox Glass: тёплая латунь, глубокая ель, гранат, шампанское и чистый морозный белый.
// Всё SVG без растра и без backdrop-filter (OBS не размывает игру). Слой лежит под виджетами и не ловит клики.
// Лёгкая тема — сдержанная: тонкая бронзовая гирлянда с мягким тёплым свечением, немного снега, ёлочка и тихий костёр.
// Полная — богаче: двойная латунная нить, еловые ветки в углах, остролист на крючках, гранёные подвески, больше снега и угли.
import type { SeasonIntensity } from '#shared/seasons';

const props = defineProps<{ intensity: SeasonIntensity }>();
const full = computed(() => props.intensity === 'full');

// Палитра Fox Glass для праздников (приглушённее золота джекпота и сундука)
const BULB_PALETTE = [
  { core: '#fff7e3', mid: '#f2dfb6', edge: '#b59258', glow: '#f2dfb6' }, // шампанское
  { core: '#ffe8b8', mid: '#e6b566', edge: '#996d2b', glow: '#e6b566' }, // латунь
  { core: '#ffd0d4', mid: '#cf5f67', edge: '#7d2a33', glow: '#cf5f67' }, // глубокий гранат
  { core: '#e6f3fa', mid: '#94b9d1', edge: '#466882', glow: '#94b9d1' }, // морозный сапфир
] as const;

const WIRE_DARK = '#2f2923';
const WIRE_LIGHT = '#6e5c45';
const BRASS_MAIN = '#d4aa63';
const BRASS_DARK = '#8c6831';
const BRASS_SOFT = '#f0d7a6';
const PINE_LIGHT = '#3b7a68';
const PINE_MID = '#245448';
const PINE_DARK = '#12302b';
const FROST = '#e6edf4';
const BERRY_MID = '#c44b59';
const BERRY_DARK = '#7c2430';

const WIDTH = 1920;
const SEGMENT = 240;
const TOP = 5;
const SAG = 27;
const HEIGHT = 122;

type Bulb = { x: number; y: number; colorIndex: number; phase: number; tilt: number };
type Hanging = {
  kind: 'ball' | 'star' | 'drop';
  x: number;
  y: number;
  length: number;
  paletteIndex: number;
  delay: number;
  duration: number;
};

// Главная дуга провода и декоративная тонкая латунная нить (в полной теме)
const segments = Array.from({ length: WIDTH / SEGMENT }, (_, i) => i);

const buildWirePath = (sag: number) =>
  segments
    .map((i) => {
      const x = i * SEGMENT;
      return `${i === 0 ? `M${x} ${TOP}` : ''} Q ${x + SEGMENT / 2} ${TOP + 2 * sag} ${x + SEGMENT} ${TOP}`;
    })
    .join(' ');

const wirePath = buildWirePath(SAG);
const filigreePath = buildWirePath(SAG + 11);

const pointOnSegment = (segment: number, t: number, sag = SAG) => ({
  x: segment * SEGMENT + t * SEGMENT,
  y: TOP + 2 * sag * 2 * t * (1 - t),
});

// Наклон лампочки по касательной к дуге, чтобы висела естественно
const bulbs = computed<Bulb[]>(() => {
  const perSegment = full.value ? 6 : 4;
  const list: Bulb[] = [];
  for (const segment of segments) {
    for (let i = 1; i <= perSegment; i++) {
      const t = i / (perSegment + 1);
      const point = pointOnSegment(segment, t);
      const index = segment * perSegment + i;
      const slope = (4 * SAG * (1 - 2 * t)) / SEGMENT;
      const tilt = Math.atan(slope) * (180 / Math.PI) * 0.28;
      list.push({
        ...point,
        colorIndex: index % BULB_PALETTE.length,
        phase: index % 4,
        tilt: Math.round(tilt * 10) / 10,
      });
    }
  }
  return list;
});

// Подвески (только в полной теме): по одной в центре каждой дуги
const KINDS: Hanging['kind'][] = ['ball', 'star', 'drop', 'ball', 'drop', 'star', 'ball', 'drop'];
const LENGTHS = [16, 26, 18, 30, 15, 25, 22, 28];
const PALETTE_ORDER = [2, 1, 0, 3, 2, 0, 1, 3];

const hangings = computed<Hanging[]>(() =>
  full.value
    ? segments.map((segment) => {
        const point = pointOnSegment(segment, 0.5);
        return {
          kind: KINDS[segment % KINDS.length]!,
          ...point,
          length: LENGTHS[segment % LENGTHS.length]!,
          paletteIndex: PALETTE_ORDER[segment % PALETTE_ORDER.length]!,
          delay: -((segment * 1.15) % 7),
          duration: 5.8 + (segment % 3) * 1.1,
        };
      })
    : [],
);

// Гранёная 8-лучевая Вифлеемская звезда (чередование длинных, коротких и внутренних лучей)
const buildStarPath = (outer: number, mid: number, inner: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const r = i % 4 === 0 ? outer : i % 2 === 0 ? mid : inner;
    const angle = (Math.PI / 8) * i - Math.PI / 2;
    return `${(Math.cos(angle) * r).toFixed(1)},${(Math.sin(angle) * r).toFixed(1)}`;
  }).join(' ');

const ORNAMENT_STAR = buildStarPath(14, 8.2, 3.6);
const ORNAMENT_STAR_FACET = buildStarPath(14, 8.2, 0.5);
const TREE_STAR = buildStarPath(16, 9.2, 4.1);

// Крючки стыков дуг (между краями)
const hollyX = Array.from({ length: WIDTH / SEGMENT - 1 }, (_, i) => (i + 1) * SEGMENT);

// Ёлочка справа внизу (viewBox 176×196, ось x = 88): 4 яруса с заснеженными фестонами + подарки у основания
const TREE_AXIS = 88;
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

// Дуги гирлянды и тонкой латунной мишуры на ёлочке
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

// Небольшие шарики на ёлке (в полной теме) для глубины и благородного блеска
const treeOrnaments = computed(() =>
  full.value
    ? [
        { x: 78, y: 74, r: 4.2, color: '#cf5f67' },
        { x: 100, y: 78, r: 3.8, color: '#e6b566' },
        { x: 68, y: 108, r: 4.6, color: '#f2dfb6' },
        { x: 93, y: 104, r: 4.4, color: '#cf5f67' },
        { x: 110, y: 112, r: 4.0, color: '#94b9d1' },
        { x: 60, y: 142, r: 4.8, color: '#e6b566' },
        { x: 83, y: 138, r: 4.2, color: '#cf5f67' },
        { x: 103, y: 144, r: 4.8, color: '#f2dfb6' },
        { x: 123, y: 146, r: 4.0, color: '#cf5f67' },
      ]
    : [],
);

// Искры и угли костра: детерминированно (только в полной теме)
const embers = computed(() =>
  full.value
    ? Array.from({ length: 8 }, (_, i) => ({
        x: 42 + ((i * 9) % 36),
        r: i % 3 === 0 ? 2.1 : 1.4,
        delay: -(i * 0.65),
        duration: 2.8 + (i % 3) * 0.7,
        drift: ((i % 5) - 2) * 8,
      }))
    : [],
);

// Снег: детерминированные кристаллы + мягкие морозные пылинки для глубины, только по боковым краям кадра
type Flake = {
  kind: 'crystal' | 'mote';
  side: 'left' | 'right';
  offset: number;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  opacity: number;
};

const STRIP = 152;
const flakes = computed<Flake[]>(() => {
  const perSide = full.value ? 15 : 8;
  let seed = 13;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const list: Flake[] = [];
  for (const side of ['left', 'right'] as const) {
    for (let i = 0; i < perSide; i++) {
      const isMote = i % 3 === 1;
      const depth = 0.4 + next() * 0.6; // ближе -> крупнее, ярче и чуть быстрее
      list.push({
        kind: isMote ? 'mote' : 'crystal',
        side,
        offset: Math.round(next() * (STRIP - 24)),
        size: Math.round(isMote ? 3 + depth * 4 : 9 + depth * 12),
        duration: Math.round(isMote ? 38 - depth * 12 : 34 - depth * 11),
        delay: -Math.round(next() * 44),
        sway: Math.round(7 + next() * 14),
        opacity: Math.round((isMote ? 0.25 + depth * 0.35 : 0.4 + depth * 0.42) * 100) / 100,
      });
    }
  }
  return list;
});
</script>

<template>
  <div
    class="christmas pointer-events-none absolute inset-0 overflow-hidden"
    :class="full ? 'is-full' : 'is-light'"
    aria-hidden="true"
  >
    <!-- Верхняя гирлянда -->
    <svg
      class="garland absolute top-0 left-0 w-full"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      preserveAspectRatio="xMidYMin meet"
    >
      <defs>
        <radialGradient
          v-for="(tone, idx) in BULB_PALETTE"
          :id="`xmas-bulb-${idx}`"
          :key="`bg-${idx}`"
          cx="38%"
          cy="32%"
          r="68%"
        >
          <stop offset="0%" :stop-color="tone.core" />
          <stop offset="48%" :stop-color="tone.mid" />
          <stop offset="100%" :stop-color="tone.edge" />
        </radialGradient>
        <radialGradient
          v-for="(tone, idx) in BULB_PALETTE"
          :id="`xmas-halo-${idx}`"
          :key="`hg-${idx}`"
        >
          <stop offset="0%" :stop-color="tone.glow" stop-opacity="0.55" />
          <stop offset="55%" :stop-color="tone.glow" stop-opacity="0.16" />
          <stop offset="100%" :stop-color="tone.glow" stop-opacity="0" />
        </radialGradient>
        <radialGradient
          v-for="(tone, idx) in BULB_PALETTE"
          :id="`xmas-bauble-${idx}`"
          :key="`ob-${idx}`"
          cx="34%"
          cy="28%"
          r="70%"
        >
          <stop offset="0%" :stop-color="tone.core" />
          <stop offset="35%" :stop-color="tone.mid" />
          <stop offset="100%" :stop-color="tone.edge" />
        </radialGradient>
        <linearGradient id="xmas-brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" :stop-color="BRASS_DARK" />
          <stop offset="45%" :stop-color="BRASS_SOFT" />
          <stop offset="100%" :stop-color="BRASS_DARK" />
        </linearGradient>
        <linearGradient id="xmas-brass-vert" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="BRASS_SOFT" />
          <stop offset="50%" :stop-color="BRASS_MAIN" />
          <stop offset="100%" :stop-color="BRASS_DARK" />
        </linearGradient>
        <radialGradient id="xmas-berry" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#f29ca6" />
          <stop offset="32%" :stop-color="BERRY_MID" />
          <stop offset="100%" :stop-color="BERRY_DARK" />
        </radialGradient>
      </defs>

      <!-- Еловые ветки в верхних углах (полная тема) -->
      <template v-if="full">
        <g
          v-for="side in [1, -1]"
          :key="`corner-${side}`"
          :transform="side === 1 ? 'translate(0 0)' : `translate(${WIDTH} 0) scale(-1 1)`"
        >
          <path d="M-8 6 Q 68 14 148 40" stroke="#18120e" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.55" />
          <path d="M-8 4 Q 68 12 148 38" stroke="#4a3728" stroke-width="3.2" fill="none" stroke-linecap="round" />
          <g stroke-linecap="round" fill="none">
            <!-- Тёмный нижний слой хвои -->
            <g :stroke="PINE_DARK" stroke-width="3">
              <path d="M12 6 l-7 20 M12 6 l12 16 M30 9 l-8 22 M30 9 l14 16 M52 14 l-7 24 M52 14 l15 16 M76 20 l-8 24 M76 20 l15 14 M102 27 l-7 20 M102 27 l14 12 M126 33 l-5 15 M126 33 l12 8" />
            </g>
            <!-- Средний слой ели -->
            <g :stroke="PINE_MID" stroke-width="2.2">
              <path d="M18 7 l-6 18 M18 7 l11 13 M38 11 l-6 19 M38 11 l13 13 M62 16 l-6 21 M62 16 l14 13 M86 22 l-6 20 M86 22 l14 11 M112 29 l-5 17 M112 29 l12 9 M134 35 l-4 13 M134 35 l10 6" />
            </g>
            <!-- Светлые кончики и иней -->
            <g :stroke="PINE_LIGHT" stroke-width="1.3">
              <path d="M24 8 l-5 14 M46 12 l-5 15 M70 18 l-5 16 M94 24 l-5 15 M118 31 l-4 12" />
            </g>
            <g :stroke="FROST" stroke-width="1.1" opacity="0.55">
              <path d="M16 5 l8 5 M44 10 l10 5 M74 17 l9 5 M106 26 l8 4" />
            </g>
          </g>
          <!-- Ягоды остролиста -->
          <circle cx="30" cy="21" r="3.6" fill="url(#xmas-berry)" />
          <circle cx="37" cy="25" r="3.4" fill="url(#xmas-berry)" />
          <circle cx="33" cy="29" r="3.2" fill="url(#xmas-berry)" />
          <circle cx="80" cy="31" r="3.4" fill="url(#xmas-berry)" />
          <circle cx="86" cy="34" r="3.0" fill="url(#xmas-berry)" />
        </g>
      </template>

      <!-- Тень провода для читаемости на ярком геймплее -->
      <path :d="wirePath" transform="translate(0 1.8)" fill="none" stroke="#000000" stroke-opacity="0.45" stroke-width="3.2" stroke-linecap="round" />

      <!-- Вторая декоративная латунная нить (полная тема) -->
      <path
        v-if="full"
        :d="filigreePath"
        fill="none"
        :stroke="BRASS_MAIN"
        stroke-opacity="0.32"
        stroke-width="1"
        stroke-dasharray="3 4"
        stroke-linecap="round"
      />

      <!-- Главный бронзовый провод -->
      <path :d="wirePath" fill="none" :stroke="WIRE_DARK" stroke-width="2.4" stroke-linecap="round" />
      <path :d="wirePath" fill="none" :stroke="WIRE_LIGHT" stroke-width="0.9" stroke-opacity="0.7" stroke-linecap="round" />

      <!-- Крепления и остролист на стыках дуг -->
      <g v-for="x in hollyX" :key="`h${x}`" :transform="`translate(${x} ${TOP})`">
        <template v-if="full">
          <!-- Фигурные зубчатые листья остролиста -->
          <path d="M0 2 C-6 -4 -14 -2 -17 4 C-13 5 -11 7 -12 10 C-7 8 -3 8 0 4 Z" :fill="PINE_MID" :stroke="PINE_DARK" stroke-width="0.7" />
          <path d="M-2 3 L-13 4.5" :stroke="PINE_LIGHT" stroke-width="0.8" fill="none" opacity="0.75" />
          <path d="M0 2 C6 -4 14 -2 17 4 C13 5 11 7 12 10 C7 8 3 8 0 4 Z" :fill="PINE_MID" :stroke="PINE_DARK" stroke-width="0.7" />
          <path d="M2 3 L13 4.5" :stroke="PINE_LIGHT" stroke-width="0.8" fill="none" opacity="0.75" />
          <circle cx="-2.4" cy="4.2" r="2.7" fill="url(#xmas-berry)" />
          <circle cx="2.6" cy="4.6" r="2.7" fill="url(#xmas-berry)" />
          <circle cx="0" cy="8.2" r="2.7" fill="url(#xmas-berry)" />
        </template>
        <template v-else>
          <circle cx="0" cy="0" r="3.4" :fill="WIRE_DARK" stroke="url(#xmas-brass)" stroke-width="1" />
        </template>
      </g>

      <!-- Подвески на нитях (полная тема) -->
      <g
        v-for="(item, index) in hangings"
        :key="`o${index}`"
        class="swing"
        :style="{
          transformOrigin: `${item.x}px ${item.y}px`,
          animationDelay: `${item.delay}s`,
          animationDuration: `${item.duration}s`,
        }"
      >
        <line :x1="item.x" :y1="item.y" :x2="item.x" :y2="item.y + item.length" :stroke="BRASS_MAIN" stroke-opacity="0.65" stroke-width="1.1" />
        <g :transform="`translate(${item.x} ${item.y + item.length})`">
          <!-- Колечко крепления -->
          <circle cx="0" cy="0" r="2.2" fill="none" stroke="url(#xmas-brass)" stroke-width="1" />

          <!-- Стеклянный шар с латунным ободком -->
          <template v-if="item.kind === 'ball'">
            <rect x="-3.4" y="1.4" width="6.8" height="4.4" rx="1" fill="url(#xmas-brass)" />
            <line x1="-3.2" y1="3.6" x2="3.2" y2="3.6" :stroke="BRASS_DARK" stroke-width="0.6" />
            <circle cx="0" cy="15.5" r="10.8" fill="#000" fill-opacity="0.28" transform="translate(0 1)" />
            <circle cx="0" cy="15.5" r="10.6" :fill="`url(#xmas-bauble-${item.paletteIndex})`" :stroke="BRASS_MAIN" stroke-opacity="0.45" stroke-width="0.7" />
            <!-- Гравированный латунный поясок -->
            <path d="M-10.2 15.8 Q 0 20.6 10.2 15.8" fill="none" stroke="url(#xmas-brass)" stroke-opacity="0.82" stroke-width="1.2" />
            <circle cx="-4.2" cy="17.8" r="0.9" :fill="BRASS_SOFT" opacity="0.8" />
            <circle cx="0" cy="18.3" r="1" :fill="BRASS_SOFT" opacity="0.9" />
            <circle cx="4.2" cy="17.8" r="0.9" :fill="BRASS_SOFT" opacity="0.8" />
            <!-- Блик стекла -->
            <ellipse cx="-3.8" cy="10.8" rx="2.6" ry="1.8" fill="#ffffff" fill-opacity="0.38" transform="rotate(-28 -3.8 10.8)" />
          </template>

          <!-- Гранёная латунная звезда -->
          <template v-else-if="item.kind === 'star'">
            <g transform="translate(0 15)" class="star">
              <circle r="16" :fill="`url(#xmas-halo-${item.paletteIndex})`" opacity="0.45" />
              <polygon :points="ORNAMENT_STAR" fill="url(#xmas-brass-vert)" :stroke="BRASS_SOFT" stroke-opacity="0.6" stroke-width="0.6" stroke-linejoin="round" />
              <polygon :points="ORNAMENT_STAR_FACET" fill="#ffffff" fill-opacity="0.16" />
              <circle cx="0" cy="0" r="2.2" :fill="BULB_PALETTE[item.paletteIndex]!.core" opacity="0.92" />
            </g>
          </template>

          <!-- Хрустальная капля с латунным колпачком -->
          <template v-else>
            <rect x="-3" y="1.4" width="6" height="4.2" rx="1" fill="url(#xmas-brass)" />
            <path d="M0 5 C 8.6 13.5 8.8 23.5 0 28.5 C -8.8 23.5 -8.6 13.5 0 5 Z" :fill="`url(#xmas-bauble-${item.paletteIndex})`" :stroke="BRASS_MAIN" stroke-opacity="0.42" stroke-width="0.7" />
            <path d="M0 6.5 L0 26.5" stroke="#ffffff" stroke-opacity="0.2" stroke-width="0.7" />
            <ellipse cx="-3" cy="15" rx="1.6" ry="3.2" fill="#ffffff" fill-opacity="0.36" transform="rotate(-10 -3 15)" />
            <circle cx="0" cy="30" r="1.4" fill="url(#xmas-brass)" />
          </template>
        </g>
      </g>

      <!-- Тёплые стеклянные лампочки гирлянды -->
      <g
        v-for="(bulb, index) in bulbs"
        :key="`b${index}`"
        class="bulb"
        :style="{ '--phase': bulb.phase }"
        :transform="`translate(${bulb.x} ${bulb.y}) rotate(${bulb.tilt})`"
      >
        <circle class="halo" cx="0" cy="12.5" r="17" :fill="`url(#xmas-halo-${bulb.colorIndex})`" />
        <!-- Латунный цоколь -->
        <rect x="-2.6" y="-1" width="5.2" height="5.6" rx="1.1" fill="url(#xmas-brass)" />
        <line x1="-2.6" y1="1.8" x2="2.6" y2="1.8" :stroke="BRASS_DARK" stroke-width="0.6" />
        <!-- Колба -->
        <ellipse cx="0" cy="11.8" rx="4.9" ry="7.2" :fill="`url(#xmas-bulb-${bulb.colorIndex})`" />
        <!-- Внутренняя нить накала и блик -->
        <path d="M-1.2 10 L0 12.2 L1.2 10" fill="none" stroke="#ffffff" stroke-opacity="0.52" stroke-width="0.7" stroke-linecap="round" />
        <ellipse cx="-1.6" cy="9.2" rx="1.3" ry="2.2" fill="#ffffff" fill-opacity="0.45" transform="rotate(-12 -1.6 9.2)" />
      </g>
    </svg>

    <!-- Ёлочка и подарки в правом нижнем углу (сидит между задним и передним слоем снега в Phaser) -->
    <svg class="tree absolute right-2 bottom-1" width="176" height="196" viewBox="0 0 176 196">
      <defs>
        <linearGradient id="xmas-tree-needles" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="PINE_LIGHT" />
          <stop offset="52%" :stop-color="PINE_MID" />
          <stop offset="100%" :stop-color="PINE_DARK" />
        </linearGradient>
        <linearGradient id="xmas-tree-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f2f6fa" />
          <stop offset="100%" stop-color="#b9c8d6" />
        </linearGradient>
        <radialGradient id="xmas-tree-halo">
          <stop offset="0%" stop-color="#fae4b4" stop-opacity="0.72" />
          <stop offset="48%" stop-color="#e6b566" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#e6b566" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="xmas-tree-trunk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#2e2119" />
          <stop offset="45%" stop-color="#5c4234" />
          <stop offset="100%" stop-color="#281c15" />
        </linearGradient>
        <linearGradient id="xmas-tree-star" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff4d1" />
          <stop offset="55%" stop-color="#e6b566" />
          <stop offset="100%" stop-color="#9e7230" />
        </linearGradient>
      </defs>

      <!-- Тень основания, снежный сугроб и ствол -->
      <ellipse cx="88" cy="186" rx="64" ry="7.5" fill="#000000" fill-opacity="0.45" />
      <ellipse cx="88" cy="183" rx="60" ry="6.5" fill="url(#xmas-tree-snow)" fill-opacity="0.9" />
      <rect x="80" y="168" width="16" height="15" rx="2" fill="url(#xmas-tree-trunk)" />

      <!-- Четыре яруса хвои снизу вверх: градиент, тень справа, снежная кромка -->
      <g v-for="tier in [...tiers].reverse()" :key="tier.apex">
        <path :d="tier.body" fill="url(#xmas-tree-needles)" />
        <path :d="tier.shade" fill="#071a18" fill-opacity="0.28" />
        <path :d="tier.lipHighlight" stroke="#6aa692" stroke-opacity="0.25" stroke-width="2" stroke-linecap="round" />
        <path :d="tier.edge" fill="none" stroke="#000000" stroke-opacity="0.24" stroke-width="3.4" stroke-linecap="round" transform="translate(0 1.4)" />
        <path :d="tier.edge" fill="none" :stroke="FROST" stroke-opacity="0.88" stroke-width="2.4" stroke-linecap="round" />
      </g>

      <!-- Тонкая бронзовая нить и золотистая лента гирлянды -->
      <path
        v-for="(swag, index) in swags"
        :key="`tw${index}`"
        :d="swagPath(swag)"
        fill="none"
        stroke="#0e2924"
        stroke-opacity="0.92"
        stroke-width="1.6"
        stroke-linecap="round"
      />
      <path
        v-for="(swag, index) in swags"
        :key="`tt${index}`"
        :d="swagPath(swag)"
        fill="none"
        :stroke="BRASS_MAIN"
        stroke-opacity="0.4"
        stroke-width="0.9"
        stroke-dasharray="2 3"
        stroke-linecap="round"
      />

      <!-- Мини-шарики (полная тема) -->
      <g v-for="(orb, index) in treeOrnaments" :key="`to${index}`">
        <circle :cx="orb.x" :cy="orb.y" :r="orb.r" :fill="orb.color" />
        <circle :cx="orb.x - orb.r * 0.3" :cy="orb.y - orb.r * 0.3" :r="orb.r * 0.3" fill="#ffffff" fill-opacity="0.52" />
      </g>

      <!-- Огни ёлочки -->
      <g v-for="(bulb, index) in treeBulbs" :key="`tb${index}`" class="bulb" :style="{ '--phase': bulb.phase }">
        <circle :cx="bulb.x" :cy="bulb.y" r="7.5" :fill="bulb.color" fill-opacity="0.18" />
        <circle :cx="bulb.x" :cy="bulb.y" r="3.4" :fill="bulb.color" fill-opacity="0.42" />
        <circle :cx="bulb.x" :cy="bulb.y" r="2.1" :fill="bulb.color" />
        <circle :cx="bulb.x - 0.6" :cy="bulb.y - 0.6" r="0.7" fill="#fffaf0" fill-opacity="0.9" />
      </g>

      <!-- Гранёная латунная звезда-макушка -->
      <circle cx="88" cy="20" r="21" fill="url(#xmas-tree-halo)" class="star" />
      <polygon
        :points="TREE_STAR"
        transform="translate(88 20)"
        fill="url(#xmas-tree-star)"
        :stroke="BRASS_SOFT"
        stroke-opacity="0.7"
        stroke-width="0.7"
        stroke-linejoin="round"
        class="star"
      />
      <circle cx="88" cy="20" r="2.6" fill="#fff9e8" opacity="0.9" />

      <!-- Подарки под ёлкой в палитре Fox Glass (гранат, латунь, морозный сапфир) -->
      <g class="tree-gifts">
        <!-- Левый подарок: глубокий гранат с латунной лентой -->
        <g transform="translate(30 163)">
          <rect x="0" y="4" width="26" height="20" rx="2.2" fill="#8e2c38" stroke="#4f1720" stroke-width="0.8" />
          <rect x="-1.5" y="1.5" width="29" height="5" rx="1.4" fill="#a83846" stroke="#4f1720" stroke-width="0.7" />
          <rect x="10.8" y="1.5" width="4.4" height="22.5" fill="#e6b566" />
          <rect x="0" y="11.5" width="26" height="3.6" fill="#d4aa63" fill-opacity="0.86" />
          <path d="M13 1.5 C9 -3.2 4 -1.6 7 1.5 Z M13 1.5 C17 -3.2 22 -1.6 19 1.5 Z" fill="#f0d7a6" />
        </g>

        <!-- Правый подарок: морозный сапфир с лентой шампанского -->
        <g transform="translate(114 166)">
          <rect x="0" y="3.5" width="24" height="17.5" rx="2" fill="#3a5d78" stroke="#1e3547" stroke-width="0.8" />
          <rect x="-1.2" y="1" width="26.4" height="4.5" rx="1.2" fill="#4b7391" stroke="#1e3547" stroke-width="0.7" />
          <rect x="10" y="1" width="4" height="20" fill="#f2dfb6" />
          <rect x="0" y="10" width="24" height="3.2" fill="#e6cf9e" fill-opacity="0.85" />
          <path d="M12 1 C8.5 -3 4.2 -1.4 7 1 Z M12 1 C15.5 -3 19.8 -1.4 17 1 Z" fill="#fff2cf" />
        </g>

        <!-- Дополнительный декор в полной теме: золотисто-латунная коробочка впереди и леденец-трость -->
        <template v-if="full">
          <g transform="translate(56 171)">
            <rect x="0" y="3" width="19" height="14" rx="1.8" fill="#c99b50" stroke="#70511e" stroke-width="0.7" />
            <rect x="-1" y="0.8" width="21" height="3.8" rx="1" fill="#deb46a" stroke="#70511e" stroke-width="0.7" />
            <rect x="7.8" y="0.8" width="3.4" height="16.2" fill="#b83b4a" />
            <path d="M9.5 0.8 C6.8 -2.5 3.6 -1.2 5.6 0.8 Z M9.5 0.8 C12.2 -2.5 15.4 -1.2 13.4 0.8 Z" fill="#cf5f67" />
          </g>
          <!-- Леденец-трость (candy cane) у правого подарка -->
          <g transform="translate(141 168) rotate(14)">
            <path
              d="M4 17 L4 5 C4 1.5 9.5 1.5 9.5 5"
              fill="none"
              stroke="#f4f7fa"
              stroke-width="3.2"
              stroke-linecap="round"
            />
            <path
              d="M4 17 L4 5 C4 1.5 9.5 1.5 9.5 5"
              fill="none"
              stroke="#cf4e5a"
              stroke-width="3.2"
              stroke-dasharray="2.5 3.2"
              stroke-linecap="round"
            />
          </g>
          <!-- Упавший золотой шарик у подножия -->
          <circle cx="105" cy="182" r="4" fill="#cf5f67" />
          <circle cx="103.8" cy="180.8" r="1.2" fill="#ffffff" fill-opacity="0.55" />
        </template>
      </g>
    </svg>

    <!-- Костёр по центру нижней полосы (только украшение, мягкий тёплый огонь) -->
    <svg class="campfire absolute bottom-0 left-1/2 -translate-x-1/2" width="120" height="118" viewBox="0 0 120 118">
      <defs>
        <radialGradient id="xmas-fire-glow">
          <stop offset="0%" stop-color="#e8a454" stop-opacity="0.52" />
          <stop offset="52%" stop-color="#c96b2e" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#c96b2e" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="xmas-fire-outer" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#b84a27" />
          <stop offset="55%" stop-color="#df7c3b" />
          <stop offset="100%" stop-color="#f0c36e" />
        </linearGradient>
        <linearGradient id="xmas-fire-mid" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#e3883b" />
          <stop offset="100%" stop-color="#f7dca0" />
        </linearGradient>
      </defs>

      <!-- Тёплое пятно света и тень под дровами -->
      <ellipse cx="60" cy="102" rx="54" ry="15" fill="url(#xmas-fire-glow)" class="fire-glow" />
      <ellipse cx="60" cy="109" rx="34" ry="5.5" fill="#000000" fill-opacity="0.45" />

      <!-- Трёхслойное пламя -->
      <g class="flame flame-outer">
        <path d="M60 22 C75 44 86 60 77 84 C73 97 47 97 43 84 C34 60 45 44 60 22 Z" fill="url(#xmas-fire-outer)" />
      </g>
      <g class="flame flame-mid">
        <path d="M60 40 C70 55 76 66 71 84 C68 93 52 93 49 84 C44 66 50 55 60 40 Z" fill="url(#xmas-fire-mid)" />
      </g>
      <g class="flame flame-inner">
        <path d="M60 58 C65 68 68 76 65 85 C63 91 57 91 55 85 C52 76 55 68 60 58 Z" fill="#fff3d1" />
      </g>

      <!-- Угли у основания -->
      <g fill="#f0a856" opacity="0.72">
        <ellipse cx="52" cy="102" rx="4" ry="1.8" />
        <ellipse cx="63" cy="104" rx="5" ry="2" />
        <ellipse cx="70" cy="101" rx="3.2" ry="1.6" />
      </g>

      <!-- Скрещенные дрова с тёплым отблеском и кольцами на срезах -->
      <g stroke-linecap="round">
        <line x1="34" y1="106" x2="86" y2="104" stroke="#2c1d16" stroke-width="8.5" />
        <line x1="26" y1="112" x2="90" y2="97" stroke="#4c3327" stroke-width="10" />
        <line x1="94" y1="112" x2="30" y2="97" stroke="#5b3f31" stroke-width="10" />
        <line x1="28" y1="109.5" x2="88" y2="95.5" stroke="#b57a4a" stroke-width="1.8" stroke-opacity="0.52" />
        <line x1="92" y1="109.5" x2="32" y2="95.5" stroke="#c78a54" stroke-width="1.8" stroke-opacity="0.48" />
      </g>
      <g>
        <circle cx="26" cy="112" r="4.8" fill="#c79e72" />
        <circle cx="26" cy="112" r="2.7" fill="none" stroke="#85623f" stroke-width="0.9" />
        <circle cx="94" cy="112" r="4.8" fill="#c79e72" />
        <circle cx="94" cy="112" r="2.7" fill="none" stroke="#85623f" stroke-width="0.9" />
      </g>

      <!-- Поднимающиеся искры (только в полной теме) -->
      <g class="embers" fill="#f7cf86">
        <circle
          v-for="(ember, index) in embers"
          :key="`em${index}`"
          :cx="ember.x"
          cy="76"
          :r="ember.r"
          class="ember"
          :style="{
            animationDelay: `${ember.delay}s`,
            animationDuration: `${ember.duration}s`,
            '--drift': `${ember.drift}px`,
          }"
        />
      </g>
    </svg>

    <!-- Снежинки и морозная пыльца по боковым краям -->
    <div
      v-for="(flake, index) in flakes"
      :key="`f${index}`"
      class="flake absolute top-0"
      :style="{
        [flake.side]: `${flake.offset}px`,
        width: `${flake.size}px`,
        height: `${flake.size}px`,
        opacity: flake.opacity,
        animationDuration: `${flake.duration}s`,
        animationDelay: `${flake.delay}s`,
        '--sway': `${flake.sway}px`,
      }"
    >
      <svg
        v-if="flake.kind === 'crystal'"
        viewBox="-12 -12 24 24"
        class="flake-art h-full w-full"
        :style="{ animationDuration: `${flake.duration / 3.2}s`, animationDelay: `${flake.delay}s` }"
      >
        <g :stroke="FROST" stroke-width="1.3" stroke-linecap="round" fill="none">
          <g v-for="angle in [0, 60, 120]" :key="angle" :transform="`rotate(${angle})`">
            <line x1="0" y1="-10" x2="0" y2="10" />
            <polyline points="-2.6,-6.8 0,-4.4 2.6,-6.8" />
            <polyline points="-2.6,6.8 0,4.4 2.6,6.8" />
          </g>
          <circle cx="0" cy="0" r="1.4" :fill="FROST" stroke="none" />
        </g>
      </svg>
      <svg
        v-else
        viewBox="0 0 10 10"
        class="flake-art h-full w-full"
        :style="{ animationDuration: `${flake.duration / 2.6}s`, animationDelay: `${flake.delay}s` }"
      >
        <circle cx="5" cy="5" r="4.2" :fill="FROST" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.tree {
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.42));
}

.campfire {
  filter: drop-shadow(0 0 8px rgba(232, 164, 84, 0.28));
}
.is-light .campfire {
  transform-origin: bottom center;
  scale: 0.82;
}

.flame {
  transform-origin: 60px 92px;
  animation: flame-flicker 1.25s ease-in-out infinite alternate;
}
.flame-mid {
  animation-duration: 0.95s;
  animation-delay: -0.45s;
}
.flame-inner {
  animation-duration: 0.72s;
  animation-delay: -0.2s;
}
.fire-glow {
  animation: fire-breath 2.8s ease-in-out infinite alternate;
}
.ember {
  opacity: 0;
  animation: ember-rise 3.2s ease-out infinite;
}

@keyframes flame-flicker {
  from {
    transform: scale(1, 0.94) skewX(-1.8deg);
  }
  to {
    transform: scale(0.96, 1.05) skewX(1.8deg);
  }
}
@keyframes fire-breath {
  from {
    opacity: 0.65;
  }
  to {
    opacity: 1;
  }
}
@keyframes ember-rise {
  0% {
    opacity: 0.9;
    transform: translate3d(0, 0, 0) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate3d(var(--drift), -64px, 0) scale(0.4);
  }
}

.garland {
  opacity: 0.88;
}
.is-full .garland {
  opacity: 1;
}

.is-light .flake {
  filter: opacity(0.55) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35));
}
.is-full .flake {
  filter: opacity(0.84) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35));
}

.bulb {
  --cycle: 5.6s;
  animation: bulb-glow var(--cycle) ease-in-out infinite;
  animation-delay: calc(var(--cycle) * var(--phase) / -4);
}
.is-full .bulb {
  --cycle: 3.8s;
  animation-name: bulb-glow-full;
}
.halo {
  opacity: 0.24;
}
.is-full .halo {
  opacity: 0.42;
}

@keyframes bulb-glow {
  0%,
  100% {
    opacity: 0.62;
  }
  40%,
  60% {
    opacity: 1;
  }
}
@keyframes bulb-glow-full {
  0%,
  100% {
    opacity: 0.38;
  }
  42%,
  58% {
    opacity: 1;
  }
}

.swing {
  animation: swing 6.2s ease-in-out infinite alternate;
}
@keyframes swing {
  from {
    transform: rotate(-3.4deg);
  }
  to {
    transform: rotate(3.4deg);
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

.flake {
  transform: translateY(-40px);
  animation: snow-fall linear infinite;
}
@keyframes snow-fall {
  from {
    transform: translateY(-40px);
  }
  to {
    transform: translateY(1120px);
  }
}
.flake-art {
  animation: snow-sway ease-in-out infinite alternate;
}
@keyframes snow-sway {
  from {
    transform: translateX(calc(var(--sway) * -1)) rotate(-22deg);
  }
  to {
    transform: translateX(var(--sway)) rotate(22deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .flame,
  .flame-mid,
  .flame-inner,
  .fire-glow,
  .ember,
  .bulb,
  .swing,
  .star,
  .flake-art {
    animation: none !important;
  }
  .flake {
    animation: none !important;
    display: none;
  }
  .ember {
    display: none;
  }
}
</style>
