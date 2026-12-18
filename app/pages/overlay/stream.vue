<script setup lang="ts">
// OBS Browser Source: 1920×1080, прозрачный фон. Шапка стрима справа сверху.
useTransparentPage();
const { $socket } = useNuxtApp();
onMounted(() => $socket.connect());
onBeforeUnmount(() => $socket.disconnect());
</script>

<template>
  <OverlayStage>
    <header class="flex w-full justify-end">
      <div class="flex items-center gap-x-2 pt-2 pr-3">
        <!-- Банк слева от XP. Ряд прижат вправо, поэтому XP не сдвигается -->
        <RouletteTicker />
        <StreamXpWidget />
      </div>
    </header>
    <StreamXpBoost />
  </OverlayStage>
</template>
