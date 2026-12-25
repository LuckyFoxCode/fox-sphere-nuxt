<script setup lang="ts">
// Базовый слой «Живой мир» (4 времени года + 4 плавные фазы суток).
// Рисуется под праздниками и виджетами, не затемняет центр игры.
import { getCampfireLevel, getNightFactor, type ResolvedWorld } from '#shared/world';

const props = defineProps<{
  /** Переопределение мира для превью (/dev/seasons, /dev/scenes); без пропа берётся состояние с сервера */
  previewWorld?: ResolvedWorld | null;
  /** Скрыть базовое дерево (когда активно Рождество и стоит нарядная ёлка) */
  hideTree?: boolean;
  /** Показать мягкий звёздный намёк ночью (для полноэкранных сцен chatting / brb) */
  showStars?: boolean;
}>();

const world = useWorld();
const seasons = useSeasons();

const isPreview = computed(() => props.previewWorld !== undefined);
const active = computed<ResolvedWorld | null>(() =>
  isPreview.value ? (props.previewWorld ?? null) : world.resolved.value,
);

const shouldHideTree = computed(() => {
  if (props.hideTree !== undefined) return props.hideTree;
  return !isPreview.value && seasons.active('christmas') !== null;
});

const campfireLevel = computed(() =>
  active.value ? getCampfireLevel(active.value.season, active.value.weights) : 0,
);
const nightFactor = computed(() => (active.value ? getNightFactor(active.value.weights) : 0));

// Мягкая цветокоррекция дерева под текущую фазу суток (утро свежее, закат янтарный, ночь глубже)
const treeFilter = computed(() => {
  if (!active.value) return 'none';
  const w = active.value.weights;
  const brightness = 1 * w.day + 1.03 * w.morning + 0.96 * w.sunset + 0.78 * w.night;
  const saturate = 1 * w.day + 0.94 * w.morning + 1.12 * w.sunset + 0.82 * w.night;
  const sepia = 0.04 * w.morning + 0.18 * w.sunset + 0.02 * w.night;
  return `brightness(${brightness.toFixed(3)}) saturate(${saturate.toFixed(3)}) sepia(${sepia.toFixed(3)})`;
});

// Едва заметная атмосферная подсветка самой нижней кромки (не трогает центр кадра и не красит снег в оранжевый)
const bottomGlowStyle = computed(() => {
  if (!active.value) return {};
  const w = active.value.weights;
  const isWinter = active.value.season === 'winter';
  const sunsetAlpha = (w.sunset * (isWinter ? 0.06 : 0.11)).toFixed(3);
  const nightAlpha = (w.night * (isWinter ? 0.14 : 0.18)).toFixed(3);
  const morningAlpha = (w.morning * 0.08).toFixed(3);
  return {
    background: `linear-gradient(to top, rgba(218, 146, 84, ${sunsetAlpha}) 0%, transparent 100%), linear-gradient(to top, rgba(16, 28, 54, ${nightAlpha}) 0%, transparent 100%), linear-gradient(to top, rgba(168, 206, 232, ${morningAlpha}) 0%, transparent 100%)`,
  };
});

// Детерминированные звёзды для полноэкранных сцен (chatting / brb) ночью
const STARS = Array.from({ length: 28 }, (_, i) => {
  const x = ((i * 197 + 43) % 1840) + 40;
  const y = ((i * 89 + 29) % 420) + 24;
  const r = i % 5 === 0 ? 1.8 : i % 2 === 0 ? 1.2 : 0.9;
  const brass = i % 6 === 0;
  return {
    x,
    y,
    r,
    color: brass ? '#f2dfb6' : '#dce9f7',
    delay: -((i * 0.85) % 6),
    duration: 3.6 + (i % 4) * 1.1,
  };
});

onMounted(() => {
  if (!isPreview.value) world.start();
});
onBeforeUnmount(() => {
  if (!isPreview.value) world.stop();
});
</script>

<template>
  <div v-if="active" class="world-layer pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <!-- Едва заметный световой оттенок по нижней кромке -->
    <div class="world-edge absolute inset-x-0 bottom-0 h-32" :style="bottomGlowStyle" />

    <!-- Звёздный намёк ночью на полноэкранных сценах (chatting / brb) -->
    <svg
      v-if="showStars"
      class="world-stars absolute inset-x-0 top-0 h-[480px] w-full"
      viewBox="0 0 1920 480"
      preserveAspectRatio="xMidYMin slice"
      :style="{ opacity: Math.max(0, (nightFactor - 0.2) * 1.15) }"
    >
      <circle
        v-for="(star, idx) in STARS"
        :key="`st${idx}`"
        :cx="star.x"
        :cy="star.y"
        :r="star.r"
        :fill="star.color"
        class="star-twinkle"
        :style="{ animationDelay: `${star.delay}s`, animationDuration: `${star.duration}s` }"
      />
    </svg>

    <!-- Сплошной задний слой земли (снег/трава/листья) — лежит ЗА деревом, ёлкой и героями -->
    <WorldBackFloor :world="active" />

    <!-- Сезонное дерево справа внизу (скрывается, когда Рождество ставит нарядную ёлку) -->
    <div v-if="!shouldHideTree" class="tree-light absolute inset-0" :style="{ filter: treeFilter }">
      <WorldTree :season="active.season" :full="active.intensity === 'full'" />
    </div>

    <!-- Костёр по центру внизу (реагирует на сезон и фазу суток) -->
    <WorldCampfire :level="campfireLevel" :night-factor="nightFactor" :full="active.intensity === 'full'" />

    <!-- Сезонные частицы по боковым краям -->
    <WorldParticles :season="active.season" :full="active.intensity === 'full'" :night-factor="nightFactor" />
  </div>
</template>

<style scoped>
.tree-light {
  transition: filter 1.2s ease;
}
.world-edge {
  transition: opacity 1.2s ease;
}
.world-stars {
  transition: opacity 1.4s ease;
}
.star-twinkle {
  animation: star-pulse ease-in-out infinite alternate;
}
@keyframes star-pulse {
  from {
    opacity: 0.24;
  }
  to {
    opacity: 0.88;
  }
}
@media (prefers-reduced-motion: reduce) {
  .star-twinkle {
    animation: none;
  }
}
</style>
