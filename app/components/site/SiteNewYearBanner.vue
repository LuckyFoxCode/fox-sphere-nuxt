<script setup lang="ts">
// Плашка на главной: поздравление слева и отрывной календарик справа с числом дней до Нового года
// (в январе вместо дней стоит номер года). Только пока включена праздничная тема.
import { newYearInfo } from '#shared/newYear';

const nowIso = useState('site-ny-date', () => new Date().toISOString());
const { year, daysLeft } = newYearInfo(new Date(nowIso.value));
const started = daysLeft === 0;
const { t, fill, plural } = useSiteI18n();
</script>

<template>
  <UCard class="h-full" :ui="{ body: 'flex h-full items-center' }">
    <div class="flex w-full items-center gap-4">
      <UIcon name="i-lucide-tree-pine" class="size-9 shrink-0 text-success" aria-hidden="true" />
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 class="text-base font-semibold text-highlighted">{{ started ? fill(t.banner.started, { year }) : t.banner.title }}</h2>
        <p class="text-sm text-muted">{{ started ? t.banner.wish : fill(t.banner.until, { year }) }}</p>
      </div>
      <div
        role="img"
        class="flex min-w-18 shrink-0 flex-col overflow-hidden rounded-lg text-center ring ring-default"
        :aria-label="started ? String(year) : fill(plural(daysLeft, t.banner.daysLeft), { n: daysLeft })"
      >
        <span class="bg-red-600 px-2 py-0.5 text-xs font-semibold tracking-wider text-white uppercase" aria-hidden="true">
          {{ started ? t.banner.new : plural(daysLeft, t.banner.days) }}
        </span>
        <span class="px-2 py-1 text-2xl leading-tight font-bold text-highlighted tabular-nums" aria-hidden="true">
          {{ started ? year : daysLeft }}
        </span>
      </div>
    </div>
  </UCard>
</template>
