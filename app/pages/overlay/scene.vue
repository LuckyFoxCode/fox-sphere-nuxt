<script setup lang="ts">
// Вся сцена одной страницей: герои, чат, единая верхняя шапка (таймер, отсчёт босса, буст XP,
// банк и XP стрима), рулетка, лотерея, карточка профиля, лидерборд, магазин и алерты.
// OBS Browser Source: 1920×1080 или 2560×1440 (2K), прозрачный фон. Масштаб подстраивается сам.
useTransparentPage();
const { $socket } = useNuxtApp();
const chat = useChatStore();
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
    <!-- Сезонные украшения (Рождество и др.) самым нижним слоем: всё остальное рисуется поверх них -->
    <SeasonLayer />

    <!-- Герои первыми: идут под всеми остальными слоями, как нижний этаж сцены -->
    <HeroLane v-if="widgets.on('heroes')" />

    <!-- Единая шапка справа сверху, растёт влево; режим full / minimal переключается в админке -->
    <OverlayHeader
      :mode="widgets.headerMode.value"
      :show-header="widgets.on('header')"
      :show-timer="widgets.on('timer')"
      :show-raid-boss="widgets.on('raidboss')"
    />

    <!-- Цель фолловеров из Twitch справа сверху под шапкой; режим full / minimal переключается в админке -->
    <FollowGoalWidget
      v-if="widgets.on('followgoal')"
      :mode="widgets.followGoalMode.value"
      :header-mode="widgets.headerMode.value"
      :show-header="widgets.on('header')"
      :show-timer="widgets.on('timer')"
      :show-raid-boss="widgets.on('raidboss')"
    />

    <!-- Плеер музыки слева сверху; режим full / minimal переключается в админке отдельно от шапки -->
    <div v-if="widgets.on('music')" class="absolute top-4 left-5 z-10">
      <MusicWidget :mode="widgets.musicMode.value" />
    </div>

    <div v-if="widgets.on('chat')" class="absolute bottom-44 left-5 w-[420px]">
      <ChatWidget :messages="chat.messages" />
    </div>

    <RouletteWidget v-if="widgets.on('roulette')" />
    <LotteryWidget v-if="widgets.on('lottery')" />
    <ProfileWidget v-if="widgets.on('profile')" />
    <LeaderboardWidget v-if="widgets.on('leaderboard')" />
    <ShopWidget v-if="widgets.on('shop')" />
    <TowerWidget v-if="widgets.on('tower')" />
    <RaidBossWidget v-if="widgets.on('raidboss')" />

    <div v-if="widgets.on('alerts')" class="absolute bottom-48 left-1/2 -translate-x-1/2">
      <AlertWidget />
    </div>
  </OverlayStage>
</template>
