<script setup lang="ts">
// OBS Browser Source: Stream Ending scene (1920×1080 or 2560×1440).
useHead({ title: 'Stream Ending · fox-sphere' });
</script>

<template>
  <SceneShell v-slot="{ musicMode }">
    <SceneEnding :music-mode="musicMode" />
  </SceneShell>
</template>
