<script setup lang="ts">
// День святого Валентина в стиле Fox Glass: памятная стеклянная плашка под MusicWidget (`top-[92px] left-5`),
// в полной теме — невесомая латунная верхняя нить с подвесными гранатовыми/розовыми сердечками и бантами-каплями,
// плюс бархатные сердечки и шампанские искры по боковым краям кадра. Без backdrop-filter. Слой не ловит клики.
import type { SeasonIntensity } from '#shared/seasons';

const props = defineProps<{ intensity: SeasonIntensity; hidePlaque?: boolean }>();
const full = computed(() => props.intensity === 'full');

const HEART_COLORS = ['#c96f85', '#a84a62', '#dba0ad', '#f0d7a8', '#e6b566'] as const;
const HEART_PATH =
  'M12 20.6s-7.2-4.4-9.2-9C1 8.1 3.1 4.6 6.6 4.6c1.9 0 3.5 1.1 5.4 3.1 1.9-2 3.5-3.1 5.4-3.1 3.5 0 5.6 3.5 3.8 7-2 4.6-9.2 9-9.2 9z';

// Невесомая верхняя нить с подвесными сердечками (только в полной теме)
const WIDTH = 1920;
const SEGMENT = 320;
const TOP = 4;
const SAG = 21;
const segments = Array.from({ length: WIDTH / SEGMENT }, (_, i) => i);

const buildWirePath = (sag: number) =>
  segments
    .map((i) => {
      const x = i * SEGMENT;
      return `${i === 0 ? `M${x} ${TOP}` : ''} Q ${x + SEGMENT / 2} ${TOP + 2 * sag} ${x + SEGMENT} ${TOP}`;
    })
    .join(' ');

const cordPath = buildWirePath(SAG);
const cordPathFine = buildWirePath(SAG + 8);

const pointOnSegment = (segment: number, t: number, sag = SAG) => ({
  x: segment * SEGMENT + t * SEGMENT,
  y: TOP + 2 * sag * 2 * t * (1 - t),
});

type HangingHeart = {
  x: number;
  y: number;
  length: number;
  size: number;
  filled: boolean;
  paletteIndex: number;
  delay: number;
};

const HANG_PALETTE = [
  { fill: 'url(#val-drop-garnet)', stroke: '#f0cb88' },
  { fill: 'url(#val-drop-blush)', stroke: '#f7e3bd' },
  { fill: 'url(#val-drop-brass)', stroke: '#fff3d6' },
] as const;

const hangingHearts = computed<HangingHeart[]>(() => {
  if (!full.value) return [];
  const list: HangingHeart[] = [];
  for (const segment of segments) {
    for (const [i, t] of [0.22, 0.5, 0.78].entries()) {
      const pt = pointOnSegment(segment, t);
      const isCenter = i === 1;
      list.push({
        x: pt.x,
        y: pt.y,
        length: isCenter ? 22 : 11 + (segment % 2) * 4,
        size: isCenter ? 16 : 11.5,
        filled: isCenter || segment % 2 === 0,
        paletteIndex: (segment + i) % HANG_PALETTE.length,
        delay: -(((segment * 3 + i) * 0.65) % 6),
      });
    }
  }
  return list;
});

const knots = Array.from({ length: WIDTH / SEGMENT - 1 }, (_, i) => (i + 1) * SEGMENT);

// Парящие вверх сердечки и шампанские искры по боковым краям
type Heart = {
  id: number;
  kind: 'filled' | 'outline' | 'mote';
  side: 'left' | 'right';
  offset: string;
  color: string;
  size: number;
  delay: string;
  duration: string;
  drift: string;
  tilt: string;
  opacity: number;
};

const hearts = computed<Heart[]>(() => {
  const count = full.value ? 28 : 12;
  let seed = 47;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, (_, index) => {
    const side: 'left' | 'right' = index % 2 === 0 ? 'left' : 'right';
    const roll = index % 5;
    const kind: Heart['kind'] = full.value && roll === 4 ? 'mote' : roll === 2 ? 'outline' : 'filled';
    const depth = 0.4 + next() * 0.6;
    return {
      id: index,
      kind,
      side,
      offset: `${(1 + next() * 9.5).toFixed(1)}%`,
      color: kind === 'mote' ? '#f7e3bd' : HEART_COLORS[index % HEART_COLORS.length]!,
      size: Math.round(kind === 'mote' ? 6 + depth * 5 : 13 + depth * 17),
      delay: `${-(next() * 14).toFixed(2)}s`,
      duration: `${(11 + (1 - depth) * 7).toFixed(2)}s`,
      drift: `${Math.round(((index % 5) - 2) * 10)}px`,
      tilt: `${Math.round((next() - 0.5) * 24)}deg`,
      opacity: Math.round((kind === 'outline' ? 0.45 + depth * 0.35 : 0.5 + depth * 0.4) * 100) / 100,
    };
  });
});
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <!-- Невесомая верхняя нить с подвесными сердечками (только в полной теме) -->
    <svg
      v-if="full"
      class="val-garland absolute top-0 left-0 w-full"
      :viewBox="`0 0 ${WIDTH} 88`"
      preserveAspectRatio="xMidYMin meet"
    >
      <defs>
        <linearGradient id="val-top-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c96f85" stop-opacity="0.2" />
          <stop offset="100%" stop-color="#000000" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="val-rose-cord" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#9e6d68" />
          <stop offset="50%" stop-color="#f0d7c4" />
          <stop offset="100%" stop-color="#9e6d68" />
        </linearGradient>
        <radialGradient id="val-drop-garnet" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#f0a8b8" />
          <stop offset="48%" stop-color="#b84a63" />
          <stop offset="100%" stop-color="#6b2235" />
        </radialGradient>
        <radialGradient id="val-drop-blush" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#fff0ec" />
          <stop offset="50%" stop-color="#dba0ad" />
          <stop offset="100%" stop-color="#8c4e5e" />
        </radialGradient>
        <radialGradient id="val-drop-brass" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#fff6db" />
          <stop offset="52%" stop-color="#e6b566" />
          <stop offset="100%" stop-color="#966c2b" />
        </radialGradient>
      </defs>

      <!-- Мягкая розовато-латунная дымка у верхней кромки -->
      <rect x="0" y="0" :width="WIDTH" height="26" fill="url(#val-top-glow)" />

      <!-- Тень нити -->
      <path :d="cordPath" transform="translate(0 1.4)" fill="none" stroke="#000000" stroke-opacity="0.38" stroke-width="2.4" stroke-linecap="round" />

      <!-- Вторая тонкая пунктирная нить -->
      <path :d="cordPathFine" fill="none" stroke="#dba0ad" stroke-opacity="0.36" stroke-width="0.9" stroke-dasharray="2.5 4.5" stroke-linecap="round" />

      <!-- Основная нить цвета розового золота -->
      <path :d="cordPath" fill="none" stroke="url(#val-rose-cord)" stroke-width="1.3" stroke-linecap="round" />

      <!-- Подвесные сердечки -->
      <g
        v-for="(item, index) in hangingHearts"
        :key="`hh${index}`"
        :transform="`translate(${item.x} ${item.y})`"
      >
        <g class="val-swing" :style="{ animationDelay: `${item.delay}s` }">
          <line
            x1="0"
            y1="0"
            x2="0"
            :y2="item.length"
            stroke="#e8c8b6"
            stroke-opacity="0.65"
            stroke-width="0.85"
          />
          <circle cx="0" :cy="item.length - 0.5" r="1.3" fill="#f0d7a8" />
          <g :transform="`translate(${-item.size / 2} ${item.length}) scale(${item.size / 24})`">
            <path
              v-if="item.filled"
              :d="HEART_PATH"
              :fill="HANG_PALETTE[item.paletteIndex]!.fill"
              :stroke="HANG_PALETTE[item.paletteIndex]!.stroke"
              stroke-opacity="0.55"
              stroke-width="0.9"
            />
            <path
              v-if="item.filled"
              d="M6.8 7.6 C7.6 6.6 9 6.5 9.8 7.3"
              fill="none"
              stroke="#fff7f0"
              stroke-opacity="0.52"
              stroke-width="1.5"
              stroke-linecap="round"
            />
            <path
              v-else
              :d="HEART_PATH"
              fill="#24151e"
              fill-opacity="0.5"
              stroke="#f0cb88"
              stroke-opacity="0.78"
              stroke-width="1.6"
            />
          </g>
        </g>
      </g>

      <!-- Изящные бусины и искры на стыках дуг -->
      <g v-for="(x, kIdx) in knots" :key="`vk${x}`" :transform="`translate(${x} ${TOP})`">
        <g class="val-swing" :style="{ animationDelay: `${-(kIdx * 0.9)}s` }">
          <line x1="0" y1="3" x2="0" y2="18" stroke="#dba0ad" stroke-opacity="0.6" stroke-width="0.85" />
          <path d="M0 17 L1.8 22 L6.8 23.8 L1.8 25.6 L0 30.6 L-1.8 25.6 L-6.8 23.8 L-1.8 22 Z" fill="#f7e3bd" opacity="0.88" />
        </g>
        <circle cx="0" cy="0" r="3.4" fill="#291721" stroke="#dba0ad" stroke-width="1.1" />
        <circle cx="0" cy="0" r="1.2" fill="#f7e3bd" />
      </g>
    </svg>

    <!-- Плывущие вверх сердечки и шампанские искры по боковым краям -->
    <div
      v-for="heart in hearts"
      :key="heart.id"
      class="heart-wrap absolute bottom-0"
      :style="{
        [heart.side]: heart.offset,
        animationDelay: heart.delay,
        animationDuration: heart.duration,
        '--drift': heart.drift,
        '--max-opacity': heart.opacity,
      }"
    >
      <svg
        v-if="heart.kind === 'mote'"
        viewBox="0 0 16 16"
        class="heart-tilt block"
        :style="{
          width: `${heart.size}px`,
          height: `${heart.size}px`,
          color: heart.color,
          '--tilt': heart.tilt,
        }"
      >
        <path fill="currentColor" d="M8 0 L9.4 6.6 L16 8 L9.4 9.4 L8 16 L6.6 9.4 L0 8 L6.6 6.6 Z" />
      </svg>
      <svg
        v-else
        viewBox="0 0 24 24"
        class="heart-tilt block"
        :style="{
          width: `${heart.size}px`,
          height: `${heart.size}px`,
          color: heart.color,
          '--tilt': heart.tilt,
        }"
      >
        <path
          v-if="heart.kind === 'filled'"
          fill="currentColor"
          :d="HEART_PATH"
        />
        <path
          v-if="heart.kind === 'filled'"
          d="M6.8 7.5 C7.6 6.6 9 6.5 9.8 7.2"
          fill="none"
          stroke="#fff7f0"
          stroke-opacity="0.42"
          stroke-width="1.3"
          stroke-linecap="round"
        />
        <path
          v-else
          fill="none"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linejoin="round"
          :d="HEART_PATH"
        />
      </svg>
    </div>

    <!-- Памятная стеклянная плашка под MusicWidget (выровнена по left-5) -->
    <div v-if="!hidePlaque" class="absolute top-[92px] left-5">
      <GlassFrame
        surface="strong"
        class="fox-sheen flex items-center gap-3 rounded-2xl py-2.5 pr-4 pl-2.5"
      >
        <span
          class="pointer-events-none absolute inset-x-4 top-0 h-px opacity-75"
          :style="{ background: 'linear-gradient(90deg, transparent, #dba0ad, #f0cb88, transparent)' }"
        />

        <!-- Медальон с гранатово-латунным сердцем -->
        <div
          class="valentine-medallion relative flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <svg viewBox="0 0 28 28" class="heart-beat size-6.5 shrink-0" fill="none">
            <defs>
              <radialGradient id="val-heart-grad" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stop-color="#f0b6c2" />
                <stop offset="45%" stop-color="#c96f85" />
                <stop offset="100%" stop-color="#7d2f44" />
              </radialGradient>
            </defs>
            <path
              d="M14 23.6s-8.2-5-10.5-10.2C1.5 9.3 3.9 5.4 7.8 5.4c2.2 0 4 1.3 6.2 3.5 2.2-2.2 4-3.5 6.2-3.5 3.9 0 6.3 3.9 4.3 8-2.3 5.2-10.5 10.2-10.5 10.2z"
              fill="url(#val-heart-grad)"
              stroke="#f0d7a8"
              stroke-opacity="0.55"
              stroke-width="0.9"
            />
            <path
              d="M7.6 8.8 C8.6 7.5 10.4 7.4 11.4 8.3"
              stroke="#fff6ee"
              stroke-opacity="0.62"
              stroke-width="1.35"
              stroke-linecap="round"
            />
            <circle cx="19.5" cy="9.2" r="1.2" fill="#f7e3bd" opacity="0.7" />
          </svg>
        </div>

        <div class="flex min-w-0 flex-col gap-0.5 pr-1">
          <div class="flex items-center gap-1.5 text-[10px] leading-none font-semibold tracking-[0.16em] text-[#e5aab8] uppercase">
            <svg viewBox="0 0 10 10" class="size-2 shrink-0 text-[#dba0ad]" fill="currentColor">
              <path d="M5 0 L6.3 3.7 L10 5 L6.3 6.3 L5 10 L3.7 6.3 L0 5 L3.7 3.7 Z" />
            </svg>
            <span>February 14</span>
          </div>

          <div class="text-[14px] leading-tight font-semibold tracking-tight text-white">
            Valentine’s Day
          </div>

          <div class="text-[10.5px] leading-none text-zinc-400">
            Send some warmth in chat
          </div>
        </div>
      </GlassFrame>
    </div>
  </div>
</template>

<style scoped>
.val-garland {
  opacity: 0.94;
}
.val-swing {
  transform-origin: 0 0;
  animation: val-swing 5.8s ease-in-out infinite alternate;
}

.valentine-medallion {
  background: radial-gradient(circle at 35% 25%, rgba(44, 28, 38, 0.98) 0%, rgba(16, 13, 19, 0.98) 100%);
  border: 1.5px solid rgba(219, 160, 173, 0.62);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.72),
    inset 0 1px 0 rgba(255, 240, 232, 0.18),
    0 8px 22px rgba(0, 0, 0, 0.58);
}

.heart-wrap {
  opacity: 0;
  transform: translate3d(0, 24px, 0);
  animation: heart-rise linear infinite;
}
.heart-tilt {
  transform: rotate(var(--tilt, 0deg));
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.32));
}

@keyframes val-swing {
  from {
    transform: rotate(-3.2deg);
  }
  to {
    transform: rotate(3.2deg);
  }
}
@keyframes heart-rise {
  0% {
    transform: translate3d(0, 24px, 0) scale(0.78);
    opacity: 0;
  }
  12% {
    opacity: var(--max-opacity, 0.8);
  }
  50% {
    transform: translate3d(var(--drift), -520px, 0) scale(0.96);
  }
  88% {
    opacity: var(--max-opacity, 0.8);
  }
  100% {
    transform: translate3d(calc(var(--drift) * -0.4), -1060px, 0) scale(1.08);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .val-swing,
  .heart-wrap {
    animation: none !important;
  }
  .heart-wrap {
    display: none;
  }
}
</style>
