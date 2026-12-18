<script setup lang="ts">
// OBS Browser Source: 1920×1080, прозрачный фон. Карточка по команде !profile.
useTransparentPage();
const { $socket } = useNuxtApp();
onMounted(() => $socket.connect());
onBeforeUnmount(() => $socket.disconnect());
</script>

<template>
  <OverlayStage>
    <ProfileWidget />
  </OverlayStage>
</template>
