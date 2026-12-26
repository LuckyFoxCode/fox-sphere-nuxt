<script setup lang="ts">
// Interactive stage overlay layer for live stream scenes.
// - Full mode (Starting, BRB, Chatting): all stage windows via shared useStageQueueStore() + AlertWidget.
// - `alertsOnly` (Ending): only AlertWidget so late follows/raids/subs still celebrate on the outro screen.
// Respects admin widget toggles via shared useWidgets() state (polled by SceneShell).
withDefaults(
  defineProps<{
    alertsOnly?: boolean;
  }>(),
  { alertsOnly: false },
);

const widgets = useWidgets();
</script>

<template>
  <div class="pointer-events-none absolute inset-0 z-30">
    <template v-if="!alertsOnly">
      <RouletteWidget v-if="widgets.on('roulette')" />
      <LotteryWidget v-if="widgets.on('lottery')" />
      <ProfileWidget v-if="widgets.on('profile')" />
      <LeaderboardWidget v-if="widgets.on('leaderboard')" />
      <ShopWidget v-if="widgets.on('shop')" />
      <TowerWidget v-if="widgets.on('tower')" />
      <PendingInviteChip v-if="widgets.on('tower')" placement="top-center" />
      <RaidBossWidget v-if="widgets.on('raidboss')" />
    </template>

    <div v-if="widgets.on('alerts')" class="absolute bottom-48 left-1/2 z-40 -translate-x-1/2">
      <AlertWidget />
    </div>
  </div>
</template>
