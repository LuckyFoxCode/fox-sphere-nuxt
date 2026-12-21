<script setup lang="ts">
// OBS Browser Source: Privacy / Secrets scene (1920×1080 or 2560×1440).
// Switch to this scene to hide passwords, .env files, tokens, and private screens during live coding.
useHead({ title: 'Secrets · fox-sphere' });
</script>

<template>
  <SceneShell v-slot="{ musicMode }">
    <SceneSecrets :music-mode="musicMode" />
  </SceneShell>
</template>
