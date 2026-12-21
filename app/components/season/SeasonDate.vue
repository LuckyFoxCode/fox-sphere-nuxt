<script setup lang="ts">
// Личные даты канала на оверлее в стиле Fox Glass: памятная стеклянная табличка под MusicWidget (`top-[92px] left-5`).
// В полной теме: изящная верхняя гирлянда-вымпелы (art-deco латунь/обсидиан для affiliate, праздничные вымпелы для birthday)
// и фольгированное конфетти по боковым краям кадра. Без backdrop-filter. Слой не ловит клики.
import { AFFILIATE_SINCE, BIRTHDAY, affiliateYearsShown } from '#shared/channelDates';
import type { SeasonIntensity } from '#shared/seasons';

const props = defineProps<{ id: 'affiliate' | 'birthday'; intensity: SeasonIntensity; hidePlaque?: boolean }>();
const full = computed(() => props.intensity === 'full');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const formatShortDate = (month: number, day: number, year?: number) => {
  const base = `${MONTHS[month - 1]} ${day}`;
  return year ? `${base}, ${year}` : base;
};

const years = computed(() => affiliateYearsShown(new Date()));
const affiliateTitle = computed(() => `${years.value} ${years.value === 1 ? 'Year' : 'Years'} Anniversary`);
const affiliateSinceLabel = `Since ${formatShortDate(AFFILIATE_SINCE.month, AFFILIATE_SINCE.day, AFFILIATE_SINCE.year)}`;
const birthdayDateLabel = `luckyfoxcode · ${formatShortDate(BIRTHDAY.month, BIRTHDAY.day)}`;

const isAffiliate = computed(() => props.id === 'affiliate');

// Верхняя гирлянда-вымпелы (1920×88, только в полной теме)
const WIDTH = 1920;
const SEGMENT = 320;
const TOP = 4;
const SAG = 22;
const segments = Array.from({ length: WIDTH / SEGMENT }, (_, i) => i);

const buildWirePath = (sag: number) =>
  segments
    .map((i) => {
      const x = i * SEGMENT;
      return `${i === 0 ? `M${x} ${TOP}` : ''} Q ${x + SEGMENT / 2} ${TOP + 2 * sag} ${x + SEGMENT} ${TOP}`;
    })
    .join(' ');

const cordPath = buildWirePath(SAG);
const cordPathLower = buildWirePath(SAG + 6);

const pointOnSegment = (segment: number, t: number, sag = SAG) => ({
  x: segment * SEGMENT + t * SEGMENT,
  y: TOP + 2 * sag * 2 * t * (1 - t),
});

// Палитры флажков: для годовщины — благородный обсидиан/латунь/шампань; для дня рождения — гранат/латунь/сапфир/шампань
const AFFILIATE_FLAGS = [
  { fill: '#1b1e29', stroke: '#d4aa63', accent: '#f0d7a6' }, // обсидиан с латунью
  { fill: '#b8893e', stroke: '#f7e3bd', accent: '#fff4d6' }, // брашированная латунь
  { fill: '#26222c', stroke: '#e6b566', accent: '#f7e3bd' }, // графитовый бархат
  { fill: '#453520', stroke: '#e6b566', accent: '#fae4b4' }, // тёплая бронза
] as const;

const BIRTHDAY_FLAGS = [
  { fill: '#913241', stroke: '#f0cb88', accent: '#ffe7ea' }, // глубокий гранат
  { fill: '#c29246', stroke: '#fae4b4', accent: '#fff6e0' }, // золотистая фольга
  { fill: '#2c475c', stroke: '#d4aa63', accent: '#dcecf7' }, // морозный сапфир
  { fill: '#23202a', stroke: '#e6b566', accent: '#f7e3bd' }, // обсидиан с латунью
] as const;

type Pennant = {
  x: number;
  y: number;
  angle: number;
  length: number;
  halfW: number;
  paletteIndex: number;
  delay: number;
  hasStar: boolean;
};

const pennants = computed<Pennant[]>(() => {
  if (!full.value) return [];
  const perSegment = 5;
  const list: Pennant[] = [];
  for (const segment of segments) {
    for (let i = 1; i <= perSegment; i++) {
      const t = i / (perSegment + 1);
      const pt = pointOnSegment(segment, t);
      const slope = (4 * SAG * (1 - 2 * t)) / SEGMENT;
      const angle = Math.round(Math.atan(slope) * (180 / Math.PI) * 0.72 * 10) / 10;
      const idx = segment * perSegment + i;
      list.push({
        x: pt.x,
        y: pt.y,
        angle,
        length: isAffiliate.value ? 26 : 24 + (i % 2) * 3,
        halfW: 13.5,
        paletteIndex: idx % 4,
        delay: -((idx * 0.45) % 6),
        hasStar: isAffiliate.value ? idx % 2 === 1 : idx % 3 === 1,
      });
    }
  }
  return list;
});

const activeFlags = computed(() => (isAffiliate.value ? AFFILIATE_FLAGS : BIRTHDAY_FLAGS));

// Тонкие подвески-кисточки и звёздочки на стыках дуг
const knots = Array.from({ length: WIDTH / SEGMENT - 1 }, (_, i) => (i + 1) * SEGMENT);

// Детерминированное фольгированное конфетти: ленточки, ромбы, квадратики и искры в палитре Fox Glass
type ConfettiPiece = {
  id: number;
  kind: 'ribbon' | 'diamond' | 'square' | 'spark';
  side: 'left' | 'right';
  offset: string;
  color: string;
  width: number;
  height: number;
  delay: string;
  duration: string;
  swayDuration: string;
  sway: string;
  tilt: number;
};

const FOIL_COLORS = ['#e6b566', '#f7e3bd', '#c95d63', '#8cb4cf', '#c49548'] as const;
const KINDS: ConfettiPiece['kind'][] = ['ribbon', 'diamond', 'square', 'ribbon', 'spark', 'square'];

const pieces = computed<ConfettiPiece[]>(() => {
  if (!full.value) return [];
  let seed = isAffiliate.value ? 31 : 73;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 30 }, (_, index) => {
    const side: 'left' | 'right' = index % 2 === 0 ? 'left' : 'right';
    const kind = KINDS[index % KINDS.length]!;
    const baseSize = 6 + Math.round(next() * 5);
    return {
      id: index,
      kind,
      side,
      offset: `${(1 + next() * 9.5).toFixed(1)}%`,
      color: FOIL_COLORS[index % FOIL_COLORS.length]!,
      width: kind === 'ribbon' ? Math.round(baseSize * 0.65) : baseSize,
      height: kind === 'ribbon' ? Math.round(baseSize * 1.9) : baseSize,
      delay: `${-(next() * 11).toFixed(2)}s`,
      duration: `${(8.5 + next() * 5.5).toFixed(2)}s`,
      swayDuration: `${(2.6 + next() * 1.8).toFixed(2)}s`,
      sway: `${Math.round(8 + next() * 16)}px`,
      tilt: Math.round(next() * 360),
    };
  });
});
</script>

<template>
  <div
    class="season-date pointer-events-none absolute inset-0 overflow-hidden"
    :class="full ? 'is-full' : 'is-light'"
    aria-hidden="true"
  >
    <!-- Верхняя праздничная гирлянда-вымпелы (только в полной теме) -->
    <svg
      v-if="full"
      class="bunting absolute top-0 left-0 w-full"
      :viewBox="`0 0 ${WIDTH} 88`"
      preserveAspectRatio="xMidYMin meet"
    >
      <defs>
        <linearGradient id="date-brass-cord" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#8c6831" />
          <stop offset="50%" stop-color="#f0d7a6" />
          <stop offset="100%" stop-color="#8c6831" />
        </linearGradient>
        <linearGradient id="date-top-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="isAffiliate ? '#e6b566' : '#c96f7b'" stop-opacity="0.2" />
          <stop offset="100%" stop-color="#000000" stop-opacity="0" />
        </linearGradient>
      </defs>

      <!-- Мягкая тёплая дымка у самой верхней кромки -->
      <rect x="0" y="0" :width="WIDTH" height="26" fill="url(#date-top-glow)" />

      <!-- Тень шнура для читаемости на ярком геймплее -->
      <path :d="cordPath" transform="translate(0 1.4)" fill="none" stroke="#000000" stroke-opacity="0.4" stroke-width="2.6" stroke-linecap="round" />

      <!-- Вторая тонкая латунная нить (пунктир) -->
      <path :d="cordPathLower" fill="none" stroke="#d4aa63" stroke-opacity="0.34" stroke-width="0.9" stroke-dasharray="3 4" stroke-linecap="round" />

      <!-- Основной латунный шнур -->
      <path :d="cordPath" fill="none" stroke="url(#date-brass-cord)" stroke-width="1.5" stroke-linecap="round" />

      <!-- Вымпелы (мягко покачиваются вокруг точки крепления) -->
      <g
        v-for="(flag, index) in pennants"
        :key="`p${index}`"
        :transform="`translate(${flag.x} ${flag.y}) rotate(${flag.angle})`"
      >
        <g class="pennant-sway" :style="{ animationDelay: `${flag.delay}s` }">
          <!-- Тень -->
          <polygon
            :points="`${-flag.halfW},1 ${flag.halfW},1 0,${flag.length + 1}`"
            fill="#000000"
            fill-opacity="0.38"
          />
          <!-- Тело вымпела (у affiliate с изящной V-выемкой-лентой, у birthday классический треугольник) -->
          <polygon
            v-if="isAffiliate"
            :points="`${-flag.halfW},0 ${flag.halfW},0 ${flag.halfW * 0.72},${flag.length * 0.76} 0,${flag.length} ${-flag.halfW * 0.72},${flag.length * 0.76}`"
            :fill="activeFlags[flag.paletteIndex]!.fill"
            :stroke="activeFlags[flag.paletteIndex]!.stroke"
            stroke-width="0.95"
            stroke-linejoin="round"
          />
          <polygon
            v-else
            :points="`${-flag.halfW},0 ${flag.halfW},0 0,${flag.length}`"
            :fill="activeFlags[flag.paletteIndex]!.fill"
            :stroke="activeFlags[flag.paletteIndex]!.stroke"
            stroke-width="0.95"
            stroke-linejoin="round"
          />
          <!-- Внутренняя тонкая кайма / отблеск -->
          <line
            :x1="-flag.halfW + 3"
            y1="2.8"
            :x2="flag.halfW - 3"
            y2="2.8"
            :stroke="activeFlags[flag.paletteIndex]!.accent"
            stroke-opacity="0.35"
            stroke-width="0.7"
          />
          <!-- Маленькая 4-лучевая звезда / бусина -->
          <path
            v-if="flag.hasStar"
            d="M0 7 L1.1 10.2 L4.3 11.3 L1.1 12.4 L0 15.6 L-1.1 12.4 L-4.3 11.3 L-1.1 10.2 Z"
            :fill="activeFlags[flag.paletteIndex]!.accent"
            opacity="0.9"
          />
          <circle
            v-else
            cx="0"
            :cy="flag.length - 1.2"
            r="1.5"
            :fill="activeFlags[flag.paletteIndex]!.stroke"
          />
        </g>
      </g>

      <!-- Латунные розетки и подвесные кисточки-ромбы на стыках дуг -->
      <g v-for="(x, kIdx) in knots" :key="`k${x}`" :transform="`translate(${x} ${TOP})`">
        <g class="pennant-sway" :style="{ animationDelay: `${-(kIdx * 0.8)}s` }">
          <line x1="0" y1="3" x2="0" y2="20" stroke="#d4aa63" stroke-opacity="0.72" stroke-width="0.95" />
          <polygon points="0,19 3.6,25 0,31 -3.6,25" :fill="isAffiliate ? '#f0cb88' : '#c95d63'" stroke="#fae4b4" stroke-width="0.7" />
          <circle cx="0" cy="33.5" r="1.3" fill="#f0d7a6" />
        </g>
        <circle cx="0" cy="0" r="3.6" fill="#231f22" stroke="#e6b566" stroke-width="1.1" />
        <circle cx="0" cy="0" r="1.2" fill="#f7e3bd" />
      </g>
    </svg>

    <!-- Боковое металлическое конфетти (полная тема) -->
    <template v-if="full">
      <div
        v-for="piece in pieces"
        :key="piece.id"
        class="confetti-track absolute top-0"
        :style="{
          [piece.side]: piece.offset,
          animationDelay: piece.delay,
          animationDuration: piece.duration,
        }"
      >
        <div
          class="confetti-sway"
          :style="{
            animationDelay: piece.delay,
            animationDuration: piece.swayDuration,
            '--sway': piece.sway,
          }"
        >
          <!-- Искра 4-лучевая -->
          <svg
            v-if="piece.kind === 'spark'"
            viewBox="0 0 16 16"
            class="confetti-spin block"
            :style="{
              width: `${piece.width + 3}px`,
              height: `${piece.height + 3}px`,
              color: piece.color,
              animationDelay: piece.delay,
              animationDuration: `${parseFloat(piece.swayDuration) * 1.15}s`,
            }"
          >
            <path fill="currentColor" d="M8 0 L9.7 6.3 L16 8 L9.7 9.7 L8 16 L6.3 9.7 L0 8 L6.3 6.3 Z" />
          </svg>
          <!-- Лента / ромб / квадратик -->
          <span
            v-else
            class="confetti-spin block"
            :class="piece.kind === 'diamond' ? 'rotate-45 rounded-[1px]' : 'rounded-[1.5px]'"
            :style="{
              width: `${piece.width}px`,
              height: `${piece.height}px`,
              background: piece.color,
              animationDelay: piece.delay,
              animationDuration: `${parseFloat(piece.swayDuration) * 0.95}s`,
              '--start-tilt': `${piece.tilt}deg`,
            }"
          />
        </div>
      </div>
    </template>

    <!-- Памятная стеклянная плашка под MusicWidget (выровнена по left-5) -->
    <div v-if="!hidePlaque" class="absolute top-[92px] left-5">
      <GlassFrame
        surface="strong"
        class="fox-sheen flex items-center gap-3 rounded-2xl py-2.5 pr-4 pl-2.5"
      >
        <!-- Тонкая верхняя латунная нить-акцент -->
        <span
          class="pointer-events-none absolute inset-x-4 top-0 h-px opacity-70"
          :style="{ background: 'linear-gradient(90deg, transparent, #f0cb88, transparent)' }"
        />

        <!-- Медальон слева -->
        <div
          class="fox-medallion-ring relative flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <template v-if="isAffiliate">
            <!-- Тонкий лавровый венец по периметру медальона -->
            <svg viewBox="0 0 44 44" class="pointer-events-none absolute inset-0 size-full text-glass-brass/55" fill="none">
              <circle cx="22" cy="22" r="17.5" stroke="currentColor" stroke-width="0.7" stroke-dasharray="1.5 2.5" />
              <path d="M12.5 31.5 C9 26.5 9.2 19 13 13.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
              <path d="M31.5 31.5 C35 26.5 34.8 19 31 13.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
              <circle cx="22" cy="5.8" r="1.4" fill="currentColor" />
            </svg>
            <span class="fox-mono relative text-xl leading-none font-bold text-glass-brass-text">
              {{ years }}
            </span>
          </template>
          <template v-else>
            <!-- Рисованный тортик с живым огоньком свечи -->
            <svg viewBox="0 0 32 32" class="size-7 shrink-0" fill="none">
              <defs>
                <linearGradient id="date-cake-body" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3a3342" />
                  <stop offset="100%" stop-color="#1e1b24" />
                </linearGradient>
                <linearGradient id="date-cake-brass" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#b9873d" />
                  <stop offset="50%" stop-color="#fae4b4" />
                  <stop offset="100%" stop-color="#b9873d" />
                </linearGradient>
              </defs>
              <path d="M5 25.5 H27" stroke="url(#date-cake-brass)" stroke-width="1.6" stroke-linecap="round" />
              <rect x="7" y="15" width="18" height="10" rx="2" fill="url(#date-cake-body)" stroke="#e6b566" stroke-width="1.15" />
              <path d="M7 17 C8.8 19.6 10.6 19.6 12 17.6 C13.4 20.2 15.6 20.2 16.8 17.6 C18.2 19.8 20.4 19.8 22 17.6 C23.2 19.2 24.4 18.8 25 17 V16.8 C25 15.8 24.2 15 23.2 15 H8.8 C7.8 15 7 15.8 7 16.8 Z" fill="#f7e3bd" opacity="0.92" />
              <rect x="14.6" y="10" width="2.8" height="5.2" rx="0.8" fill="#e6b566" />
              <g class="candle-flame">
                <circle cx="16" cy="7.2" r="4" fill="#e6b566" opacity="0.28" />
                <path d="M16 4 C17.6 6.2 17.8 7.8 16 9.3 C14.2 7.8 14.4 6.2 16 4 Z" fill="#f7e3bd" />
                <path d="M16 5.6 C16.8 6.8 16.8 7.7 16 8.6 C15.2 7.7 15.2 6.8 16 5.6 Z" fill="#ffffff" />
              </g>
            </svg>
          </template>
        </div>

        <!-- Подпись справа: понятная и завершённая -->
        <div class="flex min-w-0 flex-col gap-0.5 pr-1">
          <div class="flex items-center gap-1.5 text-[10px] leading-none font-semibold tracking-[0.16em] text-glass-brass-soft/90 uppercase">
            <svg viewBox="0 0 10 10" class="size-2 shrink-0 text-glass-brass" fill="currentColor">
              <path d="M5 0 L6.3 3.7 L10 5 L6.3 6.3 L5 10 L3.7 6.3 L0 5 L3.7 3.7 Z" />
            </svg>
            <span>{{ isAffiliate ? 'Twitch Affiliate' : 'Birthday' }}</span>
          </div>

          <div class="text-[14px] leading-tight font-semibold tracking-tight text-white">
            {{ isAffiliate ? affiliateTitle : 'Happy Birthday!' }}
          </div>

          <div class="fox-mono text-[10.5px] leading-none text-zinc-400">
            {{ isAffiliate ? affiliateSinceLabel : birthdayDateLabel }}
          </div>
        </div>
      </GlassFrame>
    </div>
  </div>
</template>

<style scoped>
.bunting {
  opacity: 0.94;
}
.pennant-sway {
  transform-origin: 0 0;
  animation: pennant-swing 5.6s ease-in-out infinite alternate;
}

.confetti-track {
  transform: translateY(-28px);
  animation: confetti-fall linear infinite;
  opacity: 0;
}
.confetti-sway {
  animation: confetti-sway ease-in-out infinite alternate;
}
.confetti-spin {
  animation: confetti-spin linear infinite;
}

.candle-flame {
  transform-origin: 16px 9px;
  animation: candle-flicker 1.4s ease-in-out infinite alternate;
}

@keyframes pennant-swing {
  from {
    transform: rotate(-2.4deg);
  }
  to {
    transform: rotate(2.4deg);
  }
}
@keyframes confetti-fall {
  0% {
    transform: translateY(-28px);
    opacity: 0;
  }
  8% {
    opacity: 0.9;
  }
  88% {
    opacity: 0.85;
  }
  100% {
    transform: translateY(1110px);
    opacity: 0;
  }
}
@keyframes confetti-sway {
  from {
    transform: translateX(calc(var(--sway) * -1));
  }
  to {
    transform: translateX(var(--sway));
  }
}
@keyframes confetti-spin {
  0% {
    transform: rotate3d(1, 0.7, 0.2, 0deg);
  }
  100% {
    transform: rotate3d(1, 0.7, 0.2, 360deg);
  }
}
@keyframes candle-flicker {
  from {
    transform: scale(0.95, 1.04) skewX(-2deg);
    opacity: 0.92;
  }
  to {
    transform: scale(1.04, 0.95) skewX(2deg);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pennant-sway,
  .confetti-track,
  .confetti-sway,
  .confetti-spin,
  .candle-flame {
    animation: none !important;
  }
  .confetti-track {
    display: none;
  }
}
</style>
