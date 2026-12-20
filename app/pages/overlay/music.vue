<script setup lang="ts">
// Отдельный оверлей плеера музыки (режим full / minimal подхватывается из настроек сцены).
useTransparentPage();
const { $socket } = useNuxtApp();
const widgets = useWidgets();
onMounted(() => {
  $socket.connect();
  widgets.start();
});
onBeforeUnmount(() => {
  $socket.disconnect();
  widgets.stop();
});
</script>

<template>
  <OverlayStage>
    <div class="absolute top-3 left-3 z-10">
      <MusicWidget :mode="widgets.musicMode.value" />
    </div>
  </OverlayStage>
</template>
