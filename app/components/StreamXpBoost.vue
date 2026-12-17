<script setup lang="ts">
// Чип «×2 · 29:59» для буста XP. Виден, только пока буст идёт.
// inline — внутри общей линии шапки (одной высоты с банком и XP); без него — отдельный чип под шапкой (/overlay/stream).
const { inline = false, right = 'right-3' } = defineProps<{ inline?: boolean; right?: string }>();
const boost = useBoostStore();

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
};
</script>

<template>
  <Transition name="boost-fade">
    <div v-if="boost.boost" :class="inline ? '' : ['absolute top-18.5 z-10', right]">
      <StickerFrame
        role="status"
        :aria-label="`Опыт ×${boost.boost.multiplier}, осталось ${formatTime(boost.secondsLeft)}`"
        :class="inline ? 'h-14 gap-x-2 py-1 pr-3 pl-2' : 'gap-x-2 py-1.5 pr-3 pl-1.5'"
      >
        <!-- Бумажная пластина: единственное место, где звучит цвет, молния графитовыми чернилами -->
        <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-paper-purple">
          <IconLightning class="size-4 text-sticker-body" />
        </span>
        <span class="text-base font-bold text-sticker-ink tabular-nums">×{{ boost.boost.multiplier }}</span>
        <!-- Фиксированная ширина, чтобы смена цифр (1 ↔ 8) не двигала соседние виджеты слева -->
        <span class="inline-block w-12 text-right text-base font-bold text-sticker-muted tabular-nums">
          {{ formatTime(boost.secondsLeft) }}
        </span>
      </StickerFrame>
    </div>
  </Transition>
</template>

<style scoped>
/* Только прозрачность и 200 мс: плашка сообщает, а не зовёт */
.boost-fade-enter-active,
.boost-fade-leave-active {
  transition: opacity 200ms ease;
}

.boost-fade-enter-from,
.boost-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .boost-fade-enter-active,
  .boost-fade-leave-active {
    transition: opacity 1ms;
  }
}
</style>
