<script setup lang="ts">
// Seasonal layer wrapper for scenes: in live OBS it uses <SeasonLayer /> (admin settings),
// in /dev/scenes preview it renders the selected theme directly without polling the server.
// Optional `cameraHole` masks snow/decor out of the transparent webcam frame on Just Chatting,
// and `hidePlaque` hides the top-left date/Valentine plaque when a camera fills that corner.
import type { SeasonId, SeasonIntensity } from '#shared/seasons';
import { buildCameraHoleMask, type SceneCameraHole } from '~/utils/scenePreview';

export interface SceneSeasonOverride {
  id: SeasonId;
  intensity: SeasonIntensity;
}

const props = defineProps<{
  preview?: boolean;
  seasonOverride?: SceneSeasonOverride | null;
  cameraHole?: SceneCameraHole;
  hidePlaque?: boolean;
}>();

const holeMaskStyle = computed(() => buildCameraHoleMask(props.cameraHole));
</script>

<template>
  <div class="pointer-events-none absolute inset-0" :style="holeMaskStyle" aria-hidden="true">
    <template v-if="preview">
      <template v-if="seasonOverride">
        <SeasonChristmas v-if="seasonOverride.id === 'christmas'" :key="`xmas-${seasonOverride.intensity}`" :intensity="seasonOverride.intensity" />
        <SeasonValentine v-else-if="seasonOverride.id === 'valentine'" :key="`val-${seasonOverride.intensity}`" :intensity="seasonOverride.intensity" :hide-plaque="hidePlaque" />
        <SeasonDate v-else-if="seasonOverride.id === 'affiliate'" :key="`aff-${seasonOverride.intensity}`" id="affiliate" :intensity="seasonOverride.intensity" :hide-plaque="hidePlaque" />
        <SeasonDate v-else-if="seasonOverride.id === 'birthday'" :key="`bday-${seasonOverride.intensity}`" id="birthday" :intensity="seasonOverride.intensity" :hide-plaque="hidePlaque" />
      </template>
    </template>
    <SeasonLayer v-else :hide-plaque="hidePlaque" />
  </div>
</template>
