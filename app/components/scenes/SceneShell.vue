<script setup lang="ts">
// Shared wrapper for OBS full-screen scenes (/overlay/starting, /brb, /chatting, /ending, /secrets).
// Connects Socket.io and polls widget display modes (music/header/follow goal) like /overlay/scene.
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
    <slot
      :header-mode="widgets.headerMode.value"
      :music-mode="widgets.musicMode.value"
      :follow-goal-mode="widgets.followGoalMode.value"
      :show-task="widgets.on('task')"
      :show-counter="widgets.on('counter')"
      :show-reactions="widgets.on('reactions')"
      :reaction-settings="widgets.reactionSettings.value"
    />
  </OverlayStage>
</template>
