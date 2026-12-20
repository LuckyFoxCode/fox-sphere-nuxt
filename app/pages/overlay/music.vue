<script setup lang="ts">
// Отдельный оверлей плеера «Fox Radio» (на случай, если хочется вынести его из общей сцены).
useTransparentPage();
const { $socket } = useNuxtApp();
onMounted(() => $socket.connect());
onBeforeUnmount(() => $socket.disconnect());
</script>

<template>
  <OverlayStage>
    <div class="absolute top-3 left-3 z-10">
      <MusicWidget />
    </div>
  </OverlayStage>
</template>
