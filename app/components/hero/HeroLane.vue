<script setup lang="ts">
import type Phaser from 'phaser';
import type { ResolvedWorld } from '#shared/world';
import type { HeroScene } from '~/phaser/HeroScene';

// Полоса героев: прозрачный холст Phaser на весь родитель и подписи над спрайтами. Phaser грузится
// динамически в onMounted: он трогает window и canvas, и на сервере его импорт упал бы. Страницы
// оверлея и так без SSR, но так компонент безопасен и там, где SSR включат.
const props = defineProps<{
  /** Переопределение мира для страниц превью (/dev/seasons); без пропа берётся активный слой «Живой мир» */
  world?: ResolvedWorld | null;
}>();

const heroes = useHeroesStore();
const liveWorld = useWorld();
const overlayScale = useOverlayScale();
const host = ref<HTMLElement | null>(null);
let game: Phaser.Game | null = null;
let scene: HeroScene | null = null;
let disposed = false;

const resolvedWorld = computed<ResolvedWorld | null>(() =>
  props.world !== undefined ? props.world : liveWorld.resolved.value,
);

watch(overlayScale, (value) => {
  scene?.setRenderScale(value);
});

watch(resolvedWorld, (value) => {
  scene?.setWorld(value);
});

onMounted(async () => {
  const { createHeroGame } = await import('~/phaser/createHeroGame');
  // Страницу могли закрыть, пока грузился chunk
  if (disposed || !host.value) return;
  const created = createHeroGame(host.value, overlayScale.value, resolvedWorld.value);
  game = created.game;
  scene = created.scene;
});

onBeforeUnmount(() => {
  disposed = true;
  game?.destroy(true);
  game = null;
  scene = null;
});
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden">
    <div
      ref="host"
      class="phaser-host absolute inset-0"
    />
    <ActiveHero
      v-for="hero in heroes.list"
      :key="hero.userId"
      :hero="hero"
    />
  </div>
</template>

<style scoped>
/* Буфер <canvas> в 2K больше логических 1920×1080 — фиксируем CSS-размер в 100% родителя */
.phaser-host :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}
</style>
