<script setup lang="ts">
// Плашка на главной: «Happy New Year!» и сколько дней осталось. Только пока включена праздничная тема.
import { newYearInfo } from '#shared/newYear';

const { year, daysLeft } = newYearInfo(new Date());
</script>

<template>
  <UCard class="w-full max-w-2xl border-success/40">
    <div class="flex items-center gap-4">
      <UIcon name="i-lucide-tree-pine" class="size-9 shrink-0 text-success" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <span class="text-lg font-semibold text-highlighted">{{ daysLeft === 0 ? `Happy ${year}!` : 'Happy New Year!' }}</span>
        <span class="text-sm text-muted">
          {{ daysLeft === 0 ? 'Wishing you a great year and lots of coins.' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} until ${year}.` }}
        </span>
      </div>
    </div>
  </UCard>
</template>
