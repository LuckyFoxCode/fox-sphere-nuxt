<script setup lang="ts">
// Общий сезонный слот верхнего декора в стиле Fox Glass для облачков героев (`bubble`)
// и особых карточек чата (`chat-special`).
// Декор сидит вплотную к верхней грани карточки/облачка без «двойной» полоски и без
// искажения пропорций (огоньки, сердечки, звёздочка и вымпелы всегда ровные).
import type { SeasonId, SeasonIntensity } from '#shared/seasons';

const props = withDefaults(
  defineProps<{
    season: SeasonId;
    intensity: SeasonIntensity;
    variant?: 'bubble' | 'chat-special';
  }>(),
  { variant: 'bubble' },
);

const full = computed(() => props.intensity === 'full');
const isBubble = computed(() => props.variant === 'bubble');

// Огоньки рождественской мини-гирлянды (палитра Fox Glass: шампанское, латунь, гранат, морозный сапфир)
const XMAS_BULBS = [
  { color: '#fff2cf', mid: '#f2dfb6', glow: 'rgba(255, 242, 207, 0.56)', phase: 0, drop: 0 },
  { color: '#ffe5a8', mid: '#e6b566', glow: 'rgba(230, 181, 102, 0.52)', phase: 1, drop: 1.5 },
  { color: '#ffd0d4', mid: '#cf5f67', glow: 'rgba(207, 95, 103, 0.5)', phase: 2, drop: 1.5 },
  { color: '#e6f3fa', mid: '#94b9d1', glow: 'rgba(148, 185, 209, 0.52)', phase: 3, drop: 0 },
] as const;

const BDAY_PENNANTS = [
  { color: '#e6b566' },
  { color: '#cf5f67' },
  { color: '#6db396' },
  { color: '#f0d7a6' },
] as const;
</script>

<template>
  <div
    aria-hidden="true"
    class="season-cap pointer-events-none absolute inset-x-0 z-20 overflow-visible"
    :class="isBubble ? 'top-0' : 'top-0'"
  >
    <!-- РОЖДЕСТВО: мягкая снежная кромка вплотную к бордеру + ровные лампочки прямо из-под снега -->
    <template v-if="season === 'christmas'">
      <svg
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        class="block w-full"
        :class="isBubble ? '-mt-[5px] h-[11px]' : 'h-[8px]'"
      >
        <path
          v-if="isBubble"
          d="M6 5.5 Q 28 0.5 56 4.8 Q 88 8.8 118 3.8 Q 150 0.2 182 4.8 Q 192 6 195 8 Q 184 9.8 166 8.2 Q 140 5.8 116 9 Q 88 11.4 58 8.2 Q 30 6 12 8.6 Q 5 9.2 4 7.2 Z"
          fill="#eef5fc"
          fill-opacity="0.95"
        />
        <path
          v-else
          d="M0 0 L200 0 L200 3.2 Q 172 8.2 142 4 Q 112 0.8 82 5.4 Q 52 8.8 24 4.2 Q 10 2.2 0 5 Z"
          fill="#eaf3fb"
          fill-opacity="0.88"
        />
      </svg>

      <div
        v-if="full"
        class="relative -mt-[3px] flex w-full items-start justify-around"
        :class="isBubble ? 'px-2.5' : 'px-5'"
      >
        <svg
          v-for="(bulb, idx) in XMAS_BULBS"
          :key="idx"
          width="14"
          height="15"
          viewBox="0 0 14 15"
          class="cap-twinkle relative shrink-0"
          :style="{ '--phase': bulb.phase, marginTop: `${bulb.drop}px` }"
        >
          <circle cx="7" cy="9" r="5.8" :fill="bulb.glow" />
          <rect x="5.4" y="1.5" width="3.2" height="2.4" rx="0.6" fill="#c99e56" />
          <ellipse cx="7" cy="8.8" rx="3" ry="3.8" :fill="bulb.mid" />
          <ellipse cx="7" cy="8.2" rx="1.9" ry="2.5" :fill="bulb.color" />
          <circle cx="5.9" cy="7" r="0.8" fill="#ffffff" fill-opacity="0.78" />
        </svg>
      </div>
    </template>

    <!-- ВАЛЕНТИН: мягкий розовый отблеск на верхней грани + сердечки как ювелирный акцент (без висящей нити) -->
    <template v-else-if="season === 'valentine'">
      <div
        v-if="!isBubble"
        class="h-[2px] w-full bg-gradient-to-r from-transparent via-pink-400/55 to-transparent"
      />
      <div
        class="flex w-full items-center justify-center"
        :class="isBubble ? '-mt-[7px] gap-3' : 'mt-[2px] gap-5'"
      >
        <svg
          v-if="full"
          width="9"
          height="9"
          viewBox="-9 -9 18 18"
          class="cap-twinkle shrink-0"
          style="--phase: 1"
        >
          <path
            d="M0 6.5 C-4.5 2.8 -8 -0.4 -8 -3.6 C-8 -6.4 -5.8 -8.2 -3.4 -8.2 C-1.6 -8.2 -0.4 -7.2 0 -6 C0.4 -7.2 1.6 -8.2 3.4 -8.2 C5.8 -8.2 8 -6.4 8 -3.6 C8 -0.4 4.5 2.8 0 6.5 Z"
            fill="#f5a8c8"
          />
        </svg>
        <svg width="12" height="12" viewBox="-9 -9 18 18" class="shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
          <path
            d="M0 6.5 C-4.5 2.8 -8 -0.4 -8 -3.6 C-8 -6.4 -5.8 -8.2 -3.4 -8.2 C-1.6 -8.2 -0.4 -7.2 0 -6 C0.4 -7.2 1.6 -8.2 3.4 -8.2 C5.8 -8.2 8 -6.4 8 -3.6 C8 -0.4 4.5 2.8 0 6.5 Z"
            fill="#e879a8"
          />
          <circle cx="-3" cy="-3.5" r="1.4" fill="#ffe6f0" fill-opacity="0.7" />
        </svg>
        <svg
          v-if="full"
          width="9"
          height="9"
          viewBox="-9 -9 18 18"
          class="cap-twinkle shrink-0"
          style="--phase: 3"
        >
          <path
            d="M0 6.5 C-4.5 2.8 -8 -0.4 -8 -3.6 C-8 -6.4 -5.8 -8.2 -3.4 -8.2 C-1.6 -8.2 -0.4 -7.2 0 -6 C0.4 -7.2 1.6 -8.2 3.4 -8.2 C5.8 -8.2 8 -6.4 8 -3.6 C8 -0.4 4.5 2.8 0 6.5 Z"
            fill="#f5a8c8"
          />
        </svg>
      </div>
    </template>

    <!-- ГОДОВЩИНА AFFILIATE: латунный блик по грани + золотая 4-лучевая звезда с лавровыми листиками прямо на кромке -->
    <template v-else-if="season === 'affiliate'">
      <div
        v-if="!isBubble"
        class="h-[2px] w-full bg-gradient-to-r from-transparent via-amber-200/55 to-transparent"
      />
      <div
        class="flex w-full items-center justify-center gap-1.5"
        :class="isBubble ? '-mt-[7px]' : 'mt-[1px]'"
      >
        <svg v-if="full" width="13" height="9" viewBox="0 0 14 10" class="shrink-0">
          <path d="M13 5 Q 7 1 1 5.5 Q 7 9 13 5 Z" fill="#d4aa63" fill-opacity="0.9" />
        </svg>
        <svg
          width="13"
          height="13"
          viewBox="-7 -7 14 14"
          class="cap-twinkle shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]"
          style="--phase: 0"
        >
          <path d="M0 -6.2 L1.6 -1.6 L6.2 0 L1.6 1.6 L0 6.2 L-1.6 1.6 L-6.2 0 L-1.6 -1.6 Z" fill="#fae6b8" />
        </svg>
        <svg v-if="full" width="13" height="9" viewBox="0 0 14 10" class="shrink-0">
          <path d="M1 5 Q 7 1 13 5.5 Q 7 9 1 5 Z" fill="#d4aa63" fill-opacity="0.9" />
        </svg>
      </div>
    </template>

    <!-- ДЕНЬ РОЖДЕНИЯ: ровные флажки-вымпелы, свисающие прямо от верхней грани карточки/облачка -->
    <template v-else-if="season === 'birthday'">
      <div
        class="flex w-full items-start justify-around"
        :class="isBubble ? 'mt-0 px-2.5' : 'mt-0 px-6'"
      >
        <svg
          v-for="(flag, idx) in full ? BDAY_PENNANTS : BDAY_PENNANTS.slice(1, 3)"
          :key="idx"
          width="11"
          height="10"
          viewBox="0 0 11 10"
          class="shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
        >
          <polygon points="0.5,0 10.5,0 5.5,9.5" :fill="flag.color" fill-opacity="0.92" />
        </svg>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cap-twinkle {
  animation: cap-twinkle 3.8s ease-in-out infinite;
  animation-delay: calc(-0.95s * var(--phase, 0));
}

@keyframes cap-twinkle {
  0%,
  100% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cap-twinkle {
    animation: none;
    opacity: 0.92;
  }
}
</style>
