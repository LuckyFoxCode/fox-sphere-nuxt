<script setup lang="ts">
// Отчёт «Экономика»: плитки, обороты по времени, причины и топы. Один вид для админки и публичного сайта;
// ссылка у строки топа есть, если страница её дала (на сайте скрытый зритель идёт без ссылки).
import type { EconomyReportData } from '#shared/economyStats';
import { COIN_REASONS } from '#shared/viewers';
import { fill, INTL_LOCALES, type SiteLocale } from '#shared/siteLocale';
import { siteText } from '#shared/siteText';

// locale — язык сайта для зрителей; админка не передаёт его и остаётся русской
const props = withDefaults(defineProps<{ data: EconomyReportData; locale?: SiteLocale }>(), { locale: 'ru' });
const t = computed(() => siteText(props.locale).economy);
const number = computed(() => new Intl.NumberFormat(INTL_LOCALES[props.locale]));
const formatNumber = (value: number): string => number.value.format(value);
const NuxtLink = resolveComponent('NuxtLink');

const signed = (value: number): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value))}`;
const net = computed(() => props.data.summary.earned - props.data.summary.spent);
const reasonName = (reason: string): string =>
  (t.value.reasons as Record<string, string>)[reason] ?? COIN_REASONS[reason] ?? reason;
const holders = computed(() => fill(t.value.report.holders, { n: formatNumber(props.data.holders) }));
const segment = computed(() => {
  const size = props.data.summary.size;
  return size < 86_400_000
    ? fill(t.value.report.hours, { n: size / 3_600_000 })
    : fill(t.value.report.days, { n: size / 86_400_000 });
});
const blocks = computed(() => [
  { title: t.value.report.topEarned, list: props.data.topEarned, tone: 'text-success', sign: '+' },
  { title: t.value.report.topSpent, list: props.data.topSpent, tone: 'text-error', sign: '−' },
]);
// Ширина полосок причин считается от самой крупной
const reasons = computed(() => {
  const list = props.data.summary.reasons;
  const max = Math.max(1, ...list.map((item) => Math.max(item.income, item.expense)));
  return list.map((item) => ({
    ...item,
    incomeShare: Math.round((item.income / max) * 100),
    expenseShare: Math.round((item.expense / max) * 100),
  }));
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <AdminStatTile :label="t.report.circulation" :value="formatNumber(data.circulation)" :hint="holders" />
      <AdminStatTile :label="t.report.earned" :value="signed(data.summary.earned)" tone="success" :hint="t.report.forPeriod" />
      <AdminStatTile :label="t.report.spent" :value="signed(-data.summary.spent)" tone="error" :hint="t.report.forPeriod" />
      <AdminStatTile
        :label="t.report.net"
        :value="signed(net)"
        :tone="net > 0 ? 'success' : net < 0 ? 'error' : undefined"
        :hint="fill(t.report.operations, { n: formatNumber(data.summary.count) })"
      />
    </dl>

    <UCard>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">{{ t.report.chartTitle }}</h2>
      </template>
      <p v-if="!data.summary.count" class="py-8 text-center text-sm text-muted">{{ t.report.noOperations }}</p>
      <AdminEconomyChart v-else :buckets="data.summary.buckets" :size="data.summary.size" :locale="locale" />
      <div v-if="data.summary.count" class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-success" /> {{ t.report.income }}</span>
        <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-error" /> {{ t.report.expense }}</span>
        <span class="sm:ml-auto">{{ fill(t.report.segment, { value: segment }) }}</span>
      </div>
    </UCard>

    <div class="grid gap-4 lg:grid-cols-2">
      <UCard>
        <template #header>
          <h2 class="text-lg font-semibold text-highlighted">{{ t.report.flowTitle }}</h2>
        </template>
        <p v-if="!reasons.length" class="py-8 text-center text-sm text-muted">{{ t.report.noOperationsShort }}</p>
        <ul v-else class="flex flex-col gap-3">
          <li v-for="item in reasons" :key="item.reason">
            <div class="flex items-baseline justify-between gap-2 text-sm">
              <span class="font-medium text-highlighted">{{ reasonName(item.reason) }}</span>
              <span class="tabular-nums text-muted">
                <span v-if="item.income" class="text-success">+{{ formatNumber(item.income) }}</span>
                <span v-if="item.income && item.expense"> / </span>
                <span v-if="item.expense" class="text-error">−{{ formatNumber(item.expense) }}</span>
              </span>
            </div>
            <div class="mt-1 flex flex-col gap-1" role="presentation">
              <div v-if="item.income" class="h-1.5 rounded-full bg-success" :style="{ width: `${Math.max(item.incomeShare, 2)}%` }" />
              <div v-if="item.expense" class="h-1.5 rounded-full bg-error" :style="{ width: `${Math.max(item.expenseShare, 2)}%` }" />
            </div>
          </li>
        </ul>
      </UCard>

      <div class="flex flex-col gap-4">
        <UCard v-for="block in blocks" :key="block.title">
          <template #header>
            <h2 class="text-lg font-semibold text-highlighted">{{ block.title }}</h2>
          </template>
          <p v-if="!block.list.length" class="text-sm text-muted">{{ t.report.nobody }}</p>
          <ol v-else class="flex flex-col divide-y divide-default">
            <li v-for="(item, index) in block.list" :key="`${index}-${item.username}`" class="flex items-center justify-between gap-3 py-2">
              <component :is="item.to ? NuxtLink : 'div'" :to="item.to" class="group flex min-w-0 items-center gap-3" :class="item.to && 'hover:underline'">
                <span class="w-5 text-sm text-muted tabular-nums">{{ index + 1 }}</span>
                <span class="truncate font-medium text-highlighted" :class="item.to && 'transition-colors group-hover:text-primary'">{{ item.username }}</span>
              </component>
              <span class="font-semibold tabular-nums" :class="block.tone">{{ block.sign }}{{ formatNumber(item.amount) }}</span>
            </li>
          </ol>
        </UCard>
      </div>
    </div>
  </div>
</template>
