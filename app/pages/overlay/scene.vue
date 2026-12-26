<script setup lang="ts">
// Вся сцена одной страницей: герои, чат, единая верхняя шапка (таймер, отсчёт босса, буст XP,
// банк и XP стрима), рулетка, лотерея, карточка профиля, лидерборд, магазин и алерты.
// OBS Browser Source: 1920×1080 или 2560×1440 (2K), прозрачный фон. Масштаб подстраивается сам.
useTransparentPage();
const { $socket } = useNuxtApp();
const chat = useChatStore();
const stream = useStreamStore();
const timer = useTimerStore();
const countdown = useRaidBossCountdownStore();
const followGoal = useFollowGoalStore();
const widgets = useWidgets();

const counterSlim = computed(
  () => widgets.on('music') && widgets.musicMode.value === 'minimal',
);

// Считаем точный отступ справа сверху под OverlayHeader и FollowGoalWidget,
// чтобы чеклист никогда не перекрывал ни чат слева, ни события/карточки по центру и снизу.
const headerVisible = computed(
  () =>
    widgets.on('header') ||
    (widgets.on('timer') && Boolean(timer.timer)) ||
    (widgets.on('raidboss') && Boolean(countdown.countdown)) ||
    (widgets.on('header') && Boolean(stream.state)),
);
const taskTopPx = computed(() => {
  let top = 16;
  if (headerVisible.value) {
    top = widgets.headerMode.value === 'minimal' ? 64 : 76;
  }
  if (widgets.on('followgoal') && followGoal.goal) {
    top += (widgets.followGoalMode.value === 'minimal' ? 38 : 74) + 12;
  }
  return top;
});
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
    <!-- Базовый слой «Живой мир» (4 времени года + день/ночь) и праздничные темы поверх него -->
    <WorldLayer />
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

    <!-- Верхний левый ряд: плеер музыки и счётчик эфира рядом (сезонная плашка остаётся ниже на top-[92px]) -->
    <div
      v-if="widgets.on('music') || widgets.on('counter')"
      class="pointer-events-none absolute top-4 left-5 z-10 flex items-start gap-3"
    >
      <MusicWidget v-if="widgets.on('music')" :mode="widgets.musicMode.value" />
      <StreamCounterChip v-if="widgets.on('counter')" :slim="counterSlim" />
    </div>

    <!-- Чеклист задач (Focus / Task Checklist) справа сверху под шапкой и Follow Goal: не мешает чату, алертам и аренам -->
    <div
      v-if="widgets.on('task')"
      class="pointer-events-none absolute right-5 z-20 transition-[top] duration-200 ease-out"
      :style="{ top: `${taskTopPx}px` }"
    >
      <FocusTaskChip />
    </div>

    <div v-if="widgets.on('chat')" class="absolute bottom-44 left-5 w-[420px]">
      <ChatWidget :messages="chat.messages" />
    </div>

    <ChatReactionsLayer
      v-if="widgets.on('reactions')"
      zone="scene"
      :sound-enabled="widgets.reactionSettings.value.soundEnabled"
      :sound-volume="widgets.reactionSettings.value.soundVolume"
    />

    <RouletteWidget v-if="widgets.on('roulette')" />
    <LotteryWidget v-if="widgets.on('lottery')" />
    <ProfileWidget v-if="widgets.on('profile')" />
    <LeaderboardWidget v-if="widgets.on('leaderboard')" />
    <ShopWidget v-if="widgets.on('shop')" />
    <TowerWidget v-if="widgets.on('tower')" />
    <PendingInviteChip v-if="widgets.on('tower')" />
    <RaidBossWidget v-if="widgets.on('raidboss')" />
    <TipsWidget v-if="widgets.on('tips')" />

    <div v-if="widgets.on('alerts')" class="absolute bottom-48 left-1/2 -translate-x-1/2">
      <AlertWidget />
    </div>
  </OverlayStage>
</template>
