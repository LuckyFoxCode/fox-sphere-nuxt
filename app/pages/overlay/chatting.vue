<script setup lang="ts">
// OBS Browser Source: Just Chatting scene (1920×1080 or 2560×1440).
// Put your webcam source BELOW this Browser Source so it shows inside the transparent 16:9 frame.
useHead({ title: 'Just Chatting · fox-sphere' });
</script>

<template>
  <SceneShell v-slot="{ headerMode, musicMode, showTask, showCounter, showReactions, reactionSettings }">
    <SceneChatting
      :header-mode="headerMode"
      :music-mode="musicMode"
      :show-task="showTask"
      :show-counter="showCounter"
      :show-reactions="showReactions"
      :reaction-settings="reactionSettings"
    />
  </SceneShell>
</template>
