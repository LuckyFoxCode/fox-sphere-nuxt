<script setup lang="ts">
// Значок ачивки для Twitch Extension: готовая WebP-миниатюра (`pivo` / `watch-streak`) либо живая SVG-оправа.
import { computed } from 'vue';
import { achievementThumbSrc } from '../api';
import AchievementGem from './AchievementGem.vue';
import { ACHIEVEMENT_FRAMES } from './groups';

const props = defineProps<{
  category: string;
  rarity: number;
  artKey: string | null;
  alt?: string;
}>();

const frame = computed(() => ACHIEVEMENT_FRAMES[props.category] ?? 'hex');
</script>

<template>
  <img
    v-if="artKey"
    :src="achievementThumbSrc(artKey)"
    :alt="alt ?? ''"
    class="ach-img"
    draggable="false"
  />
  <AchievementGem
    v-else
    :category="category"
    :rarity="rarity"
    :frame="frame"
    class="ach-gem"
  />
</template>

<style scoped>
.ach-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.ach-gem {
  width: 100%;
  height: 100%;
}
</style>
