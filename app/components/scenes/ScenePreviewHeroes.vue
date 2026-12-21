<script setup lang="ts">
// Static portrait lane used only inside /dev/scenes preview (live OBS scenes use Phaser <HeroLane />).
import { buildHeroPortraitStyle } from '~/utils/heroPortrait';
import type { ScenePreviewHero } from '~/utils/scenePreview';

withDefaults(
  defineProps<{
    heroes: ScenePreviewHero[];
    offsetX?: number;
    dimmed?: boolean;
  }>(),
  { offsetX: 0, dimmed: false },
);
</script>

<template>
  <div class="pointer-events-none absolute inset-x-0 bottom-0 h-44 overflow-hidden">
    <div class="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-amber-200/20 to-transparent" />
    <div
      v-for="hero in heroes"
      :key="hero.userId"
      class="absolute bottom-8 flex flex-col items-center"
      :class="dimmed ? 'opacity-75' : ''"
      :style="{ left: `${hero.leftPx + offsetX}px`, transform: 'translateX(-50%)' }"
    >
      <div
        class="mb-1 rounded-md border border-white/12 bg-[#0d1018]/90 px-2 py-0.5 text-[11px] font-bold"
        :style="{ color: hero.color }"
      >
        {{ hero.displayName }}
      </div>
      <div
        class="size-24 bg-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]"
        :style="buildHeroPortraitStyle(hero.heroId)"
      />
    </div>
  </div>
</template>
