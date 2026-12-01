<script setup lang="ts">
// Движение монет зрителя: график баланса за период и таблица операций с фильтром по типу. Общий для админки
// (страница зрителя) и сайта («Мой профиль»): оба отдают полную историю, новые сверху.
import {
  COIN_PERIODS,
  COIN_REASON_GROUPS,
  COIN_REASONS,
  coinReasonGroup,
  coinTotals,
  inPeriod,
  periodStart,
  withBalances,
  type AdminCoinRecord,
  type CoinPeriodId,
  type CoinReasonGroupId,
} from '#shared/viewers';

const props = defineProps<{ history: readonly AdminCoinRecord[]; coins: number }>();

const PAGE_SIZE = 30;
// Момент, от которого считаются периоды графика
const now = ref(Date.now());
const signed = (value: number): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value))}`;

// Вкладка «Монеты»: период для графика и таблицы, фильтр таблицы по группе причин
const periodId = ref<CoinPeriodId>('30');
const group = ref<CoinReasonGroupId | 'all'>('all');
const period = computed(() => COIN_PERIODS.find((item) => item.id === periodId.value)!);

const balances = computed(() => withBalances(props.history, props.coins));
const periodRecords = computed(() => inPeriod(balances.value, period.value.days, now.value));
// Баланс до первой операции периода: после самой старой операции периода минус её сумма
const startBalance = computed(() => {
  const oldest = periodRecords.value.at(-1);
  return oldest ? oldest.balanceAfter - oldest.amount : props.coins;
});
// «Всё время»: ось от первой операции, иначе от начала периода
const chartFrom = computed(() => {
  const start = periodStart(period.value.days, now.value);
  if (start !== null) return start;
  const oldest = periodRecords.value.at(-1);
  return oldest ? new Date(oldest.createdAt).getTime() : now.value - 86_400_000;
});
const periodTotals = computed(() => coinTotals(periodRecords.value));

const groupItems = computed(() => [
  { id: 'all' as const, label: 'Все', count: periodRecords.value.length },
  ...COIN_REASON_GROUPS.map((item) => ({
    id: item.id,
    label: item.label,
    count: periodRecords.value.filter((record) => coinReasonGroup(record.reason) === item.id).length,
  })),
]);
const shownRecords = computed(() =>
  group.value === 'all' ? periodRecords.value : periodRecords.value.filter((record) => coinReasonGroup(record.reason) === group.value),
);
const shownTotals = computed(() => coinTotals(shownRecords.value));

const page = ref(1);
watch([periodId, group], () => (page.value = 1));
const rows = computed(() => shownRecords.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));
const columns = [
  { accessorKey: 'createdAt', header: 'Когда' },
  { accessorKey: 'reason', header: 'Операция' },
  { accessorKey: 'amount', header: 'Монеты' },
  { accessorKey: 'balanceAfter', header: 'Баланс после' },
];
</script>

<template>
  <div class="flex flex-col gap-4">
        <UCard>
          <template #header>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-semibold text-highlighted">Движение монет</h2>
              <div class="flex gap-1" role="group" aria-label="Период">
                <UButton
                  v-for="item in COIN_PERIODS"
                  :key="item.id"
                  size="sm"
                  v-bind="choiceProps(periodId === item.id)"
                  @click="periodId = item.id"
                >
                  {{ item.label }}
                </UButton>
              </div>
            </div>
          </template>
          <AdminCoinChart :records="periodRecords" :start-balance="startBalance" :from="chartFrom" :to="now" />
        </UCard>

        <UCard>
          <template #header>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-semibold text-highlighted">История монет</h2>
              <p class="text-sm text-muted tabular-nums">
                <span class="font-semibold text-success">{{ signed(shownTotals.earned) }}</span>
                /
                <span class="font-semibold text-error">{{ signed(-shownTotals.spent) }}</span>
                · операций: {{ shownRecords.length }}
              </p>
            </div>
          </template>
          <div class="flex flex-col gap-3">
            <div class="flex flex-wrap gap-2" role="group" aria-label="Тип операции">
              <UButton
                v-for="item in groupItems"
                :key="item.id"
                size="sm"
                v-bind="choiceProps(group === item.id)"
                :disabled="item.count === 0 && item.id !== 'all'"
                @click="group = item.id"
              >
                {{ item.label }}: {{ item.count }}
              </UButton>
            </div>
            <UTable :data="rows" :columns="columns" empty="Операций нет" class="shrink-0 rounded-md border border-default">
              <template #createdAt-cell="{ row }">{{ formatShortDate(row.original.createdAt) }}</template>
              <template #reason-cell="{ row }">{{ COIN_REASONS[row.original.reason] ?? row.original.reason }}</template>
              <template #amount-cell="{ row }">
                <span class="font-semibold tabular-nums" :class="row.original.amount < 0 ? 'text-error' : 'text-success'">
                  {{ row.original.amount > 0 ? '+' : '' }}{{ formatNumber(row.original.amount) }}
                </span>
              </template>
              <template #balanceAfter-cell="{ row }">
                <span class="tabular-nums">{{ formatNumber(row.original.balanceAfter) }}</span>
              </template>
            </UTable>
            <UPagination
              v-if="shownRecords.length > PAGE_SIZE"
              v-model:page="page"
              :total="shownRecords.length"
              :items-per-page="PAGE_SIZE"
              class="self-end"
            />
          </div>
        </UCard>
  </div>
</template>
