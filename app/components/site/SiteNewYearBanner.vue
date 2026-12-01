<script setup lang="ts">
// Плашка на главной: «Happy New Year!» слева и отрывной календарик справа с числом дней до Нового года
// (в январе вместо дней стоит номер года). Только пока включена праздничная тема.
import { newYearInfo } from "#shared/newYear";

const { year, daysLeft } = newYearInfo(new Date());
const started = daysLeft === 0;
</script>

<template>
  <UCard>
    <div class="flex items-center gap-4">
      <UIcon name="i-lucide-tree-pine" class="size-9 shrink-0 text-success" />
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <span class="text-lg font-semibold text-highlighted">{{
          started ? `Happy ${year}!` : "Happy New Year!"
        }}</span>
        <span class="text-sm text-muted">{{
          started
            ? "Wishing you a great year and lots of coins."
            : `Until ${year}`
        }}</span>
      </div>
      <div
        class="flex w-16 shrink-0 flex-col overflow-hidden rounded-lg text-center ring ring-default"
        :aria-label="started ? String(year) : `${daysLeft} days left`"
      >
        <span
          class="bg-error py-0.5 text-[0.65rem] font-semibold tracking-wider text-white uppercase"
          >{{ started ? "New" : daysLeft === 1 ? "Day" : "Days" }}</span
        >
        <span
          class="py-1 text-2xl leading-tight font-bold text-highlighted tabular-nums"
          >{{ started ? year : daysLeft }}</span
        >
      </div>
    </div>
  </UCard>
</template>
