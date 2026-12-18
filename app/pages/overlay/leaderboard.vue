<script setup lang="ts">
// OBS Browser Source: 1920×1080, прозрачный фон. Карточка лидерборда по награде «Flex Leaderboard».
useTransparentPage();
const { $socket } = useNuxtApp();
onMounted(() => $socket.connect());
onBeforeUnmount(() => $socket.disconnect());
</script>

<template>
  <OverlayStage>
    <LeaderboardWidget />
  </OverlayStage>
</template>
