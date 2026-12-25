<script setup lang="ts">
// Задний слой сезонной земли (снег / трава / листья) — лежит в DOM ЗА деревом, новогодней ёлкой и героями,
// а передний динамический слой рисуется поверх в Phaser (WorldFloor.ts). Так дерево естественно сидит между слоями!
import type { ResolvedWorld } from '#shared/world';
import { OVERLAY_BASE_WIDTH } from '~/utils/overlayScale';
import { BACK_HEIGHT, computeDayTintRgb, drawBackGroundCanvas } from '~/utils/worldFloorDraw';

const props = defineProps<{
  world: ResolvedWorld;
}>();

const canvasEl = ref<HTMLCanvasElement | null>(null);
let baseCanvas: HTMLCanvasElement | null = null;
let builtKey = '';

const render = () => {
  const target = canvasEl.value;
  if (!target) return;
  const ctx = target.getContext('2d');
  if (!ctx) return;

  const { season, intensity, weights } = props.world;
  const key = `${season}:${intensity}`;
  if (key !== builtKey || !baseCanvas) {
    baseCanvas = drawBackGroundCanvas(season, intensity === 'full');
    builtKey = key;
  }

  const [r, g, b] = computeDayTintRgb(season, weights);
  ctx.clearRect(0, 0, OVERLAY_BASE_WIDTH, BACK_HEIGHT);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(baseCanvas, 0, 0);

  // Точно такое же RGB-умножение, как `setTint()` в Phaser для переднего слоя — цвета совпадают пиксель в пиксель
  if (r !== 255 || g !== 255 || b !== 255) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, 0, OVERLAY_BASE_WIDTH, BACK_HEIGHT);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
};

onMounted(render);
watch(
  () => [props.world.season, props.world.intensity, props.world.weights],
  render,
  { deep: true },
);
</script>

<template>
  <canvas
    ref="canvasEl"
    :width="OVERLAY_BASE_WIDTH"
    :height="BACK_HEIGHT"
    class="pointer-events-none absolute inset-x-0 bottom-0 block w-full"
    :style="{ opacity: world.intensity === 'full' ? 0.96 : 0.86 }"
    aria-hidden="true"
  />
</template>
