<script setup lang="ts">
// OBS Browser Source: 1920×1080, прозрачный фон. Арена рейд-босса по центру; вне боя пусто.
useTransparentPage();
const { $socket } = useNuxtApp();
onMounted(() => $socket.connect());
onBeforeUnmount(() => $socket.disconnect());
</script>

<template>
  <OverlayStage>
    <RaidBossWidget />
  </OverlayStage>
</template>
