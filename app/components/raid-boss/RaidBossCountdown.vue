<script setup lang="ts">
// Чип отсчёта до босса «раз за стрим». Виден, только пока тумблер включён, эфир идёт и босса ещё не было.
// inline — внутри общей линии шапки (одной высоты с банком и XP).
const { inline = false } = defineProps<{ inline?: boolean }>();
const countdown = useRaidBossCountdownStore();
const timer = useTimerStore();

const formatLeft = (total: number) => {
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
};
const text = computed(() => (countdown.secondsLeft > 0 ? formatLeft(countdown.secondsLeft) : 'скоро'));
</script>

<template>
  <Transition name="boss-countdown-fade">
    <div
      v-if="countdown.countdown"
      :class="
        inline
          ? ''
          : ['absolute top-2 z-10', timer.timer ? 'left-[calc(50%+11.5rem)]' : 'left-1/2 -translate-x-1/2']
      "
    >
      <StickerFrame
        role="status"
        :aria-label="`Босс через ${text}`"
        :class="inline ? 'h-14 gap-x-2 py-1 pr-3 pl-2' : 'gap-x-2 py-1.5 pr-3 pl-1.5'"
      >
        <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-paper-red">
          <IconSword class="size-4 text-sticker-body" />
        </span>
        <span class="text-sm font-bold text-sticker-ink">Босс</span>
        <!-- Фиксированная ширина, чтобы тик секунд не дёргал соседние карточки -->
        <span class="inline-block w-16 text-right text-sm font-bold text-sticker-muted tabular-nums">{{ text }}</span>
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
