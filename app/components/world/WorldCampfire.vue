<script setup lang="ts">
// Костёр по центру нижней полосы (базовый слой «Живой мир», Fox Glass).
// Реагирует на время суток: днём весной/летом — тлеющие угли и тонкий дымок; к закату и ночи —
// яркое пламя, искры (в полной теме) и тёплый круг света под героями.
const props = defineProps<{
  /** Интенсивность пламени 0..1 (см. getCampfireLevel) */
  level: number;
  /** Фактор вечера/ночи 0..1 (усиливает тёплое пятно света) */
  nightFactor: number;
  full: boolean;
}>();

const clampedLevel = computed(() => Math.max(0.12, Math.min(1, props.level)));
const flameScale = computed(() => 0.36 + clampedLevel.value * 0.64);
const flameOpacity = computed(() => Math.min(1, Math.max(0.22, (clampedLevel.value - 0.08) * 1.15)));
const smokeOpacity = computed(() => Math.max(0.14, (1 - clampedLevel.value) * 0.72));
const glowOpacity = computed(() => Math.min(1, 0.25 + clampedLevel.value * 0.45 + props.nightFactor * 0.45));
const glowScale = computed(() => 0.85 + props.nightFactor * 0.42);
const emberGlowOpacity = computed(() => 0.48 + clampedLevel.value * 0.44);

// Искры и угли костра (только в полной теме)
const embers = computed(() =>
  props.full
    ? Array.from({ length: 8 }, (_, i) => ({
        x: 42 + ((i * 9) % 36),
        r: i % 3 === 0 ? 2.1 : 1.4,
        delay: -(i * 0.65),
        duration: 2.8 + (i % 3) * 0.7,
        drift: ((i % 5) - 2) * 8,
      }))
    : [],
);

// Лёгкие струйки дыма (заметнее, когда костёр тлеет днём)
const smokeWisps = [
  { x: 56, delay: 0, duration: 4.6, drift: -10, size: 7 },
  { x: 63, delay: -1.6, duration: 5.2, drift: 9, size: 9 },
  { x: 59, delay: -3.1, duration: 4.9, drift: -6, size: 8 },
];
</script>

<template>
  <svg
    class="campfire absolute bottom-0 left-1/2 -translate-x-1/2 overflow-visible"
    :class="full ? 'is-full' : 'is-light'"
    width="120"
    height="118"
    viewBox="0 0 120 118"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="world-fire-glow">
        <stop offset="0%" stop-color="#f0b25c" stop-opacity="0.58" />
        <stop offset="48%" stop-color="#c96b2e" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#c96b2e" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="world-fire-night-pool">
        <stop offset="0%" stop-color="#e8a454" stop-opacity="0.34" />
        <stop offset="55%" stop-color="#b8602a" stop-opacity="0.12" />
        <stop offset="100%" stop-color="#b8602a" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="world-fire-outer" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#b84a27" />
        <stop offset="55%" stop-color="#df7c3b" />
        <stop offset="100%" stop-color="#f0c36e" />
      </linearGradient>
      <linearGradient id="world-fire-mid" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#e3883b" />
        <stop offset="100%" stop-color="#f7dca0" />
      </linearGradient>
    </defs>

    <!-- Широкий тёплый круг света на земле (проявляется на закате и ночью) -->
    <ellipse
      cx="60"
      cy="104"
      rx="132"
      ry="26"
      fill="url(#world-fire-night-pool)"
      class="fire-transition"
      :style="{
        opacity: nightFactor * clampedLevel,
        transformOrigin: '60px 104px',
        transform: `scale(${glowScale})`,
      }"
    />

    <!-- Ближнее пятно света и тень под дровами -->
    <ellipse
      cx="60"
      cy="102"
      rx="56"
      ry="15"
      fill="url(#world-fire-glow)"
      class="fire-glow fire-transition"
      :style="{ opacity: glowOpacity }"
    />
    <ellipse cx="60" cy="109" rx="34" ry="5.5" fill="#000000" fill-opacity="0.45" />

    <!-- Мягкий дымок от тлеющих углей -->
    <g class="fire-transition" :style="{ opacity: smokeOpacity }">
      <circle
        v-for="(wisp, idx) in smokeWisps"
        :key="`sm${idx}`"
        :cx="wisp.x"
        cy="88"
        :r="wisp.size"
        fill="#cbd5e1"
        fill-opacity="0.22"
        class="smoke"
        :style="{
          animationDelay: `${wisp.delay}s`,
          animationDuration: `${wisp.duration}s`,
          '--drift': `${wisp.drift}px`,
        }"
      />
    </g>

    <!-- Трёхслойное пламя (масштабируется по фазе суток) -->
    <g
      class="fire-transition"
      :style="{
        opacity: flameOpacity,
        transformOrigin: '60px 96px',
        transform: `scale(${flameScale})`,
      }"
    >
      <g class="flame flame-outer">
        <path d="M60 22 C75 44 86 60 77 84 C73 97 47 97 43 84 C34 60 45 44 60 22 Z" fill="url(#world-fire-outer)" />
      </g>
      <g class="flame flame-mid">
        <path d="M60 40 C70 55 76 66 71 84 C68 93 52 93 49 84 C44 66 50 55 60 40 Z" fill="url(#world-fire-mid)" />
      </g>
      <g class="flame flame-inner">
        <path d="M60 58 C65 68 68 76 65 85 C63 91 57 91 55 85 C52 76 55 68 60 58 Z" fill="#fff3d1" />
      </g>
    </g>

    <!-- Угли у основания -->
    <g fill="#f0a856" class="fire-transition" :style="{ opacity: emberGlowOpacity }">
      <ellipse cx="52" cy="102" rx="4" ry="1.8" />
      <ellipse cx="63" cy="104" rx="5" ry="2" />
      <ellipse cx="70" cy="101" rx="3.2" ry="1.6" />
    </g>

    <!-- Скрещенные дрова с тёплым отблеском и кольцами на срезах -->
    <g stroke-linecap="round">
      <line x1="34" y1="106" x2="86" y2="104" stroke="#2c1d16" stroke-width="8.5" />
      <line x1="26" y1="112" x2="90" y2="97" stroke="#4c3327" stroke-width="10" />
      <line x1="94" y1="112" x2="30" y2="97" stroke="#5b3f31" stroke-width="10" />
      <line x1="28" y1="109.5" x2="88" y2="95.5" stroke="#b57a4a" stroke-width="1.8" :stroke-opacity="0.22 + clampedLevel * 0.35" />
      <line x1="92" y1="109.5" x2="32" y2="95.5" stroke="#c78a54" stroke-width="1.8" :stroke-opacity="0.2 + clampedLevel * 0.32" />
    </g>
    <g>
      <circle cx="26" cy="112" r="4.8" fill="#c79e72" />
      <circle cx="26" cy="112" r="2.7" fill="none" stroke="#85623f" stroke-width="0.9" />
      <circle cx="94" cy="112" r="4.8" fill="#c79e72" />
      <circle cx="94" cy="112" r="2.7" fill="none" stroke="#85623f" stroke-width="0.9" />
    </g>

    <!-- Поднимающиеся искры (в полной теме, затухают днём) -->
    <g class="embers fire-transition" fill="#f7cf86" :style="{ opacity: Math.max(0, (clampedLevel - 0.35) * 1.55) }">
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
</template>

<style scoped>
.campfire {
  filter: drop-shadow(0 0 8px rgba(232, 164, 84, 0.28));
}
.is-light.campfire {
  transform-origin: bottom center;
  scale: 0.84;
}
.fire-transition {
  transition:
    opacity 1.2s ease,
    transform 1.2s ease;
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
.smoke {
  opacity: 0;
  animation: smoke-rise 4.8s ease-out infinite;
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
    filter: brightness(0.86);
  }
  to {
    filter: brightness(1.08);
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
@keyframes smoke-rise {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) scale(0.5);
  }
  22% {
    opacity: 0.55;
  }
  100% {
    opacity: 0;
    transform: translate3d(var(--drift), -54px, 0) scale(1.7);
  }
}

@media (prefers-reduced-motion: reduce) {
  .flame,
  .fire-glow,
  .ember,
  .smoke {
    animation: none;
  }
}
</style>
