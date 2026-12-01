<script setup lang="ts">
// Чип «Босс через 1:23:45» в шапке сцены: по центру, пока таймера `!timer` нет, и правее него, пока он идёт (таймер до ~11 rem в каждую сторону). Виден, только пока тумблер «Раз за стрим» включён,
// эфир идёт и босса за этот стрим ещё не было. `absolute` стоит здесь, а не в родителе: чип не двигает соседей.
const countdown = useRaidBossCountdownStore();
// Таймер `!timer` стоит по центру шапки: пока он идёт, чип уходит правее него, иначе занимает центр сам
const timer = useTimerStore();

const formatLeft = (total: number) => {
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
};
const text = computed(() => (countdown.secondsLeft > 0 ? `через ${formatLeft(countdown.secondsLeft)}` : 'скоро'));
</script>

<template>
  <Transition name="boss-countdown-fade">
    <div
      v-if="countdown.countdown"
      :class="[
        'absolute top-2 z-10',
        timer.timer ? 'left-[calc(50%+11.5rem)]' : 'left-1/2 -translate-x-1/2',
      ]"
    >
      <StickerFrame role="status" :aria-label="`Босс ${text}`" class="gap-x-2 py-1.5 pr-3 pl-1.5">
        <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-paper-red">
          <IconSword class="size-4 text-sticker-body" />
        </span>
        <span class="text-sm font-bold text-sticker-ink">Босс</span>
        <span class="text-xs font-semibold text-sticker-muted tabular-nums">{{ text }}</span>
      </StickerFrame>
    </div>
  </Transition>
</template>

<style scoped>
/* Только прозрачность: плашка сообщает, а не зовёт */
.boss-countdown-fade-enter-active,
.boss-countdown-fade-leave-active {
  transition: opacity 200ms ease;
}

.boss-countdown-fade-enter-from,
.boss-countdown-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .boss-countdown-fade-enter-active,
  .boss-countdown-fade-leave-active {
    transition: opacity 1ms;
  }
}
</style>
