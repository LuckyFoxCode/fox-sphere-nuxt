<script setup lang="ts">
// Слой живого мира и праздничных тем для полноэкранных сцен OBS:
// в эфире берёт настройки из админки (<WorldLayer /> + <SeasonLayer />),
// в превью (/dev/scenes) рисует переданные override-темы без опроса сервера.
// `cameraHole` вырезает окно под вебку на Just Chatting, `showStars` включает ночные звёзды.
import type { SeasonId, SeasonIntensity } from '#shared/seasons';
import type { ResolvedWorld } from '#shared/world';
import { buildCameraHoleMask, type SceneCameraHole } from '~/utils/scenePreview';

export interface SceneSeasonOverride {
  id: SeasonId;
  intensity: SeasonIntensity;
}

const props = defineProps<{
  preview?: boolean;
  seasonOverride?: SceneSeasonOverride | null;
  worldOverride?: ResolvedWorld | null;
  cameraHole?: SceneCameraHole;
  hidePlaque?: boolean;
  showStars?: boolean;
}>();

const holeMaskStyle = computed(() => buildCameraHoleMask(props.cameraHole));
const hidePreviewTree = computed(() => props.seasonOverride?.id === 'christmas');
</script>

<template>
  <div class="pointer-events-none absolute inset-0" :style="holeMaskStyle" aria-hidden="true">
    <template v-if="preview">
      <WorldLayer
        v-if="worldOverride"
        :preview-world="worldOverride"
        :hide-tree="hidePreviewTree"
        :show-stars="showStars"
      />
      <template v-if="seasonOverride">
        <SeasonChristmas v-if="seasonOverride.id === 'christmas'" :key="`xmas-${seasonOverride.intensity}`" :intensity="seasonOverride.intensity" />
        <SeasonValentine v-else-if="seasonOverride.id === 'valentine'" :key="`val-${seasonOverride.intensity}`" :intensity="seasonOverride.intensity" :hide-plaque="hidePlaque" />
        <SeasonDate v-else-if="seasonOverride.id === 'affiliate'" :key="`aff-${seasonOverride.intensity}`" id="affiliate" :intensity="seasonOverride.intensity" :hide-plaque="hidePlaque" />
        <SeasonDate v-else-if="seasonOverride.id === 'birthday'" :key="`bday-${seasonOverride.intensity}`" id="birthday" :intensity="seasonOverride.intensity" :hide-plaque="hidePlaque" />
      </template>
    </template>
    <template v-else>
      <WorldLayer :show-stars="showStars" />
      <SeasonLayer :hide-plaque="hidePlaque" />
    </template>
  </div>
</template>
