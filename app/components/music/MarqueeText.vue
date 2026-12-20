<script setup lang="ts">
// Бегущая строка для длинных названий треков: запускается только если текст не помещается в контейнер.
// Движется плавно через transform (без reflow), с короткой паузой в начале; при prefers-reduced-motion стоит на месте.
const props = withDefaults(
  defineProps<{
    text: string;
    speedPxPerSec?: number;
    pause?: boolean;
  }>(),
  {
    speedPxPerSec: 36,
    pause: false,
  },
);

const containerRef = ref<HTMLElement>();
const measureRef = ref<HTMLElement>();
const containerWidth = ref(0);
const textWidth = ref(0);

const isOverflowing = computed(() => textWidth.value > containerWidth.value + 2);
const distancePx = computed(() => Math.max(0, textWidth.value - containerWidth.value));

// Цикл: пауза в начале (2.2s) → плавный сдвиг → пауза в конце (1.4s) → плавный возврат
const trackStyle = computed(() => {
  if (!isOverflowing.value || props.pause) return undefined;
  const moveSec = Math.max(2.5, distancePx.value / props.speedPxPerSec);
  const totalSec = moveSec * 2 + 3.6;
  return {
    '--marquee-shift': `-${distancePx.value}px`,
    '--marquee-duration': `${totalSec.toFixed(2)}s`,
  };
});

const measure = () => {
  containerWidth.value = containerRef.value?.clientWidth ?? 0;
  textWidth.value = measureRef.value?.scrollWidth ?? 0;
};

let observer: ResizeObserver | null = null;

onMounted(() => {
  nextTick(measure);
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure);
    if (containerRef.value) observer.observe(containerRef.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

watch(
  () => props.text,
  () => nextTick(measure),
);
</script>

<template>
  <div
    ref="containerRef"
    class="relative overflow-hidden whitespace-nowrap"
    :class="isOverflowing && !pause ? 'marquee-fade' : ''"
  >
    <span
      ref="measureRef"
      class="inline-block will-change-transform"
      :class="isOverflowing && !pause ? 'marquee-scroll' : 'max-w-full truncate align-bottom'"
      :style="trackStyle"
    >
      {{ text }}
    </span>
  </div>
</template>

<style scoped>
.marquee-fade {
  -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 18px), transparent 100%);
  mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 18px), transparent 100%);
}

.marquee-scroll {
  animation: marquee-pan var(--marquee-duration, 10s) linear infinite;
}

@keyframes marquee-pan {
  0%,
  20% {
    transform: translateX(0);
  }
  48%,
  65% {
    transform: translateX(var(--marquee-shift, 0px));
  }
  92%,
  100% {
    transform: translateX(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .marquee-fade {
    -webkit-mask-image: none;
    mask-image: none;
  }
  .marquee-scroll {
    animation: none;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
