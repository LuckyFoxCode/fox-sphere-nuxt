<script setup lang="ts">
// Сезонные частицы по боковым краям кадра (полосы по 152 px — центр экрана и игра всегда чистые):
// Зима — снежинки и морозная пыльца; Весна — лепестки; Лето — светлячки вечером/ночью; Осень — падающие листья.
import type { WorldSeason } from '#shared/world';

const props = defineProps<{
  season: WorldSeason;
  full: boolean;
  nightFactor: number;
}>();

const STRIP = 152;
const FROST = '#e6edf4';

type FallingParticle = {
  kind: 'crystal' | 'mote' | 'petal' | 'leaf';
  side: 'left' | 'right';
  offset: number;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  opacity: number;
  color: string;
};

type Firefly = {
  side: 'left' | 'right';
  offset: number;
  bottom: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  driftY: number;
};

const makeRng = (initial: number) => {
  let seed = initial;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
};

const PETAL_COLORS = ['#fbe6ea', '#f4c8d4', '#fff2f4', '#e8b3c2'] as const;
const LEAF_COLORS = ['#e0b265', '#c87436', '#b5522b', '#d49a4c'] as const;

const falling = computed<FallingParticle[]>(() => {
  if (props.season === 'summer') return [];
  const next = makeRng(props.season === 'winter' ? 13 : props.season === 'spring' ? 29 : 47);
  const perSide =
    props.season === 'winter'
      ? props.full
        ? 15
        : 8
      : props.season === 'spring'
        ? props.full
          ? 8
          : 4
        : props.full
          ? 10
          : 5;

  const list: FallingParticle[] = [];
  for (const side of ['left', 'right'] as const) {
    for (let i = 0; i < perSide; i++) {
      const depth = 0.4 + next() * 0.6;
      if (props.season === 'winter') {
        const isMote = i % 3 === 1;
        list.push({
          kind: isMote ? 'mote' : 'crystal',
          side,
          offset: Math.round(next() * (STRIP - 24)),
          size: Math.round(isMote ? 3 + depth * 4 : 9 + depth * 12),
          duration: Math.round(isMote ? 38 - depth * 12 : 34 - depth * 11),
          delay: -Math.round(next() * 44),
          sway: Math.round(7 + next() * 14),
          opacity: Math.round((isMote ? 0.25 + depth * 0.35 : 0.4 + depth * 0.42) * 100) / 100,
          color: FROST,
        });
      } else if (props.season === 'spring') {
        list.push({
          kind: 'petal',
          side,
          offset: Math.round(next() * (STRIP - 22)),
          size: Math.round(9 + depth * 7),
          duration: Math.round(30 - depth * 9),
          delay: -Math.round(next() * 36),
          sway: Math.round(14 + next() * 18),
          opacity: Math.round((0.42 + depth * 0.38) * 100) / 100,
          color: PETAL_COLORS[i % PETAL_COLORS.length]!,
        });
      } else {
        list.push({
          kind: 'leaf',
          side,
          offset: Math.round(next() * (STRIP - 26)),
          size: Math.round(13 + depth * 9),
          duration: Math.round(28 - depth * 8),
          delay: -Math.round(next() * 34),
          sway: Math.round(16 + next() * 20),
          opacity: Math.round((0.5 + depth * 0.38) * 100) / 100,
          color: LEAF_COLORS[i % LEAF_COLORS.length]!,
        });
      }
    }
  }
  return list;
});

// Светлячки летом (мягко появляются на закате и ночью по краям и у земли)
const fireflies = computed<Firefly[]>(() => {
  if (props.season !== 'summer') return [];
  const next = makeRng(71);
  const perSide = props.full ? 9 : 5;
  const list: Firefly[] = [];
  for (const side of ['left', 'right'] as const) {
    for (let i = 0; i < perSide; i++) {
      list.push({
        side,
        offset: Math.round(16 + next() * (STRIP + 80)),
        bottom: Math.round(28 + next() * 260),
        size: Math.round(4 + next() * 4),
        duration: Math.round(5 + next() * 5),
        delay: -Math.round(next() * 10),
        driftX: Math.round((next() - 0.5) * 38),
        driftY: Math.round(-12 - next() * 28),
      });
    }
  }
  return list;
});

const fireflyVisibility = computed(() => Math.max(0, Math.min(1, (props.nightFactor - 0.15) / 0.65)));
</script>

<template>
  <div class="particles pointer-events-none absolute inset-0 overflow-hidden" :class="full ? 'is-full' : 'is-light'" aria-hidden="true">
    <!-- Падающие частицы (снег, лепестки, осенние листья) -->
    <div
      v-for="(item, index) in falling"
      :key="`${season}-p${index}`"
      class="falling absolute top-0"
      :style="{
        [item.side]: `${item.offset}px`,
        width: `${item.size}px`,
        height: `${item.size}px`,
        opacity: item.opacity,
        animationDuration: `${item.duration}s`,
        animationDelay: `${item.delay}s`,
        '--sway': `${item.sway}px`,
      }"
    >
      <svg
        v-if="item.kind === 'crystal'"
        viewBox="-12 -12 24 24"
        class="art h-full w-full"
        :style="{ animationDuration: `${item.duration / 3.2}s`, animationDelay: `${item.delay}s` }"
      >
        <g :stroke="item.color" stroke-width="1.3" stroke-linecap="round" fill="none">
          <g v-for="angle in [0, 60, 120]" :key="angle" :transform="`rotate(${angle})`">
            <line x1="0" y1="-10" x2="0" y2="10" />
            <polyline points="-2.6,-6.8 0,-4.4 2.6,-6.8" />
            <polyline points="-2.6,6.8 0,4.4 2.6,6.8" />
          </g>
          <circle cx="0" cy="0" r="1.4" :fill="item.color" stroke="none" />
        </g>
      </svg>

      <svg
        v-else-if="item.kind === 'mote'"
        viewBox="0 0 10 10"
        class="art h-full w-full"
        :style="{ animationDuration: `${item.duration / 2.6}s`, animationDelay: `${item.delay}s` }"
      >
        <circle cx="5" cy="5" r="4.2" :fill="item.color" />
      </svg>

      <svg
        v-else-if="item.kind === 'petal'"
        viewBox="0 0 16 16"
        class="art art-tumble h-full w-full"
        :style="{ animationDuration: `${item.duration / 3.5}s`, animationDelay: `${item.delay}s` }"
      >
        <path d="M8 1 C12 4 13 10 8 15 C3 10 4 4 8 1 Z" :fill="item.color" />
        <path d="M8 3 L8 13" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.7" />
      </svg>

      <svg
        v-else
        viewBox="0 0 20 20"
        class="art art-tumble h-full w-full"
        :style="{ animationDuration: `${item.duration / 3.2}s`, animationDelay: `${item.delay}s` }"
      >
        <path d="M10 1 C14 5 17 10 10 17 C3 10 6 5 10 1 Z" :fill="item.color" />
        <path d="M10 3 L10 19" stroke="#3b1d0f" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round" />
      </svg>
    </div>

    <!-- Летние светлячки (проявляются на закате и ночью) -->
    <div
      v-if="fireflies.length > 0"
      class="firefly-layer absolute inset-0"
      :style="{ opacity: fireflyVisibility }"
    >
      <span
        v-for="(bug, idx) in fireflies"
        :key="`ff${idx}`"
        class="firefly absolute rounded-full"
        :style="{
          [bug.side]: `${bug.offset}px`,
          bottom: `${bug.bottom}px`,
          width: `${bug.size}px`,
          height: `${bug.size}px`,
          animationDuration: `${bug.duration}s`,
          animationDelay: `${bug.delay}s`,
          '--dx': `${bug.driftX}px`,
          '--dy': `${bug.driftY}px`,
        }"
      />
    </div>
  </div>
</template>

<style scoped>
.is-light .falling {
  filter: opacity(0.58) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35));
}
.is-full .falling {
  filter: opacity(0.86) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35));
}
.falling {
  animation: particle-fall linear infinite;
}
.art {
  animation: particle-sway ease-in-out infinite alternate;
}
.art-tumble {
  animation-name: particle-tumble;
}

.firefly-layer {
  transition: opacity 1.4s ease;
}
.firefly {
  background: radial-gradient(circle, #fff8d6 0%, #f0c36e 48%, rgba(240, 195, 110, 0) 100%);
  box-shadow: 0 0 10px rgba(240, 195, 110, 0.72);
  animation: firefly-float ease-in-out infinite alternate;
}

@keyframes particle-fall {
  from {
    transform: translate3d(0, -32px, 0);
  }
  to {
    transform: translate3d(0, 1112px, 0);
  }
}
@keyframes particle-sway {
  from {
    transform: translate3d(calc(var(--sway) * -1), 0, 0) rotate(-18deg);
  }
  to {
    transform: translate3d(var(--sway), 0, 0) rotate(18deg);
  }
}
@keyframes particle-tumble {
  from {
    transform: translate3d(calc(var(--sway) * -1), 0, 0) rotate(-32deg) scaleX(0.85);
  }
  to {
    transform: translate3d(var(--sway), 0, 0) rotate(36deg) scaleX(1);
  }
}
@keyframes firefly-float {
  0% {
    opacity: 0.16;
    transform: translate3d(0, 0, 0) scale(0.75);
  }
  50% {
    opacity: 0.95;
  }
  100% {
    opacity: 0.25;
    transform: translate3d(var(--dx), var(--dy), 0) scale(1.15);
  }
}

@media (prefers-reduced-motion: reduce) {
  .falling,
  .art,
  .firefly {
    animation: none;
  }
}
</style>
