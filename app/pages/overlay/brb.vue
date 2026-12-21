<script setup lang="ts">
// OBS Browser Source: Be Right Back scene (1920×1080 or 2560×1440).
// Add ?minutes=5 to start a local countdown automatically when the scene opens (bot !timer overrides it).
useHead({ title: 'Be Right Back · fox-sphere' });
const route = useRoute();
const autoMinutes = computed(() => parseSceneMinutes(route.query.minutes));
</script>

<template>
  <SceneShell v-slot="{ musicMode, showTask }">
    <SceneBrb :music-mode="musicMode" :show-task="showTask" :auto-minutes="autoMinutes" />
  </SceneShell>
</template>
