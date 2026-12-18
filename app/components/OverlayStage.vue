<script setup lang="ts">
// Общая обёртка всех страниц оверлея: логическая сетка всегда 1920×1080, а под размер окна OBS
// (1920×1080, 2560×1440 и т. д.) сцена масштабируется через CSS zoom — в Chromium/OBS CEF это
// векторный рендер шрифтов, рамок и SVG в реальных пикселях экрана, без мыла.
import { OVERLAY_BASE_HEIGHT, OVERLAY_BASE_WIDTH, computeOverlayScale } from '~/utils/overlayScale';

const viewport = ref<HTMLElement | null>(null);

// На клиенте сразу берём размер окна, чтобы на 2K не было мигания 1080p → 2K на первом кадре
const scale = ref(
  import.meta.client ? computeOverlayScale(window.innerWidth, window.innerHeight) : 1,
);

provideOverlayScale(readonly(scale));

const updateScale = () => {
  const el = viewport.value;
  const width = el?.clientWidth || window.innerWidth;
  const height = el?.clientHeight || window.innerHeight;
  scale.value = computeOverlayScale(width, height);
};

let observer: ResizeObserver | null = null;

onMounted(() => {
  updateScale();
  if (typeof ResizeObserver !== 'undefined' && viewport.value) {
    observer = new ResizeObserver(updateScale);
    observer.observe(viewport.value);
  }
  window.addEventListener('resize', updateScale);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  window.removeEventListener('resize', updateScale);
});

const stageStyle = computed(() => {
  const base = {
    width: `${OVERLAY_BASE_WIDTH}px`,
    height: `${OVERLAY_BASE_HEIGHT}px`,
  };
  return scale.value === 1 ? base : { ...base, zoom: String(scale.value) };
});
</script>

<template>
  <div
    ref="viewport"
    class="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-transparent"
  >
    <div
      class="relative shrink-0 overflow-hidden bg-transparent"
      :style="stageStyle"
    >
      <slot />
    </div>
  </div>
</template>
