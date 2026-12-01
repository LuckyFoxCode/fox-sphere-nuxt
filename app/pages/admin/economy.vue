<script setup lang="ts">
// Экономика канала: сколько монет пришло и ушло за период, по дням, по причинам и у кого. Только чтение.
// Итоги считаются по истории операций: изменения монет без строки в истории сюда не попадают.
import type { AdminEconomy, EconomyPeriod } from '#shared/economyStats';
import { COIN_REASONS } from '#shared/viewers';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const PERIODS: { id: EconomyPeriod; label: string }[] = [
  { id: '7', label: '7 дней' },
  { id: '30', label: '30 дней' },
  { id: 'all', label: 'Всё время' },
];

const { leaveIfSignedOut } = useAdminApi();
const period = ref<EconomyPeriod>('30');
const data = ref<AdminEconomy | null>(null);
const problem = ref('');
const loading = ref(false);
// Номер последнего запроса: опоздавший ответ другого периода не должен затереть свежий
let latest = 0;

const load = async () => {
  const request = ++latest;
  loading.value = true;
  try {
    const next = await $fetch<AdminEconomy>('/api/admin/economy', { query: { period: period.value } });
    if (request !== latest) return;
    data.value = next;
    problem.value = '';
  } catch (error) {
    if (request === latest && !(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  }
  if (request === latest) loading.value = false;
};
onMounted(load);
watch(period, load);

const signed = (value: number): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value))}`;
const net = computed(() => (data.value ? data.value.summary.earned - data.value.summary.spent : 0));
const reasonName = (reason: string): string => COIN_REASONS[reason] ?? reason;
// Ширина полосок причин считается от самой крупной
const reasons = computed(() => {
  const list = data.value?.summary.reasons ?? [];
  const max = Math.max(1, ...list.map((item) => Math.max(item.income, item.expense)));
  return list.map((item) => ({
    ...item,
    incomeShare: Math.round((item.income / max) * 100),
    expenseShare: Math.round((item.expense / max) * 100),
  }));
});
</script>

<template>
  <AdminPage
    title="Экономика"
    description="Сколько монет пришло и ушло в канале. Считается по истории операций зрителей."
    feature="economy"
  >
    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      title="Не удалось загрузить данные"
      :description="problem"
      :actions="[{ label: 'Повторить', icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: load }]"
    />

    <div class="flex flex-wrap gap-2" role="group" aria-label="Период">
      <UButton v-for="item in PERIODS" :key="item.id" v-bind="choiceProps(period === item.id)" @click="period = item.id">
        {{ item.label }}
      </UButton>
    </div>

    <div v-if="!data && !problem" class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy="true">
      <USkeleton v-for="n in 4" :key="n" class="h-24 rounded-lg" />
    </div>

    <template v-if="data">
      <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStatTile label="В обороте сейчас" :value="data.circulation" :hint="`у ${data.holders} зрителей`" />
        <AdminStatTile label="Пришло" :value="signed(data.summary.earned)" tone="success" hint="за период" />
        <AdminStatTile label="Ушло" :value="signed(-data.summary.spent)" tone="error" hint="за период" />
        <AdminStatTile
          label="Итого за период"
          :value="signed(net)"
          :tone="net > 0 ? 'success' : net < 0 ? 'error' : undefined"
          :hint="`операций: ${formatNumber(data.summary.count)}`"
        />
      </dl>

      <UCard>
        <template #header>
          <h2 class="text-lg font-semibold text-highlighted">Обороты по времени</h2>
        </template>
        <p v-if="!data.summary.count" class="py-8 text-center text-sm text-muted">За период операций нет.</p>
        <AdminEconomyChart v-else :buckets="data.summary.buckets" :size="data.summary.size" />
        <div v-if="data.summary.count" class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-success" /> приход</span>
          <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-error" /> расход</span>
          <span class="sm:ml-auto">Отрезок: {{ data.summary.size < 86_400_000 ? `${data.summary.size / 3_600_000} ч` : `${data.summary.size / 86_400_000} дн.` }}</span>
        </div>
      </UCard>

      <div class="grid gap-4 lg:grid-cols-2">
        <UCard>
          <template #header>
            <h2 class="text-lg font-semibold text-highlighted">Откуда и куда уходят монеты</h2>
          </template>
          <p v-if="!reasons.length" class="text-sm text-muted">Операций за период нет.</p>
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
          <UCard v-for="block in [
            { title: 'Больше всех получили', list: data.topEarned, tone: 'text-success', sign: '+' },
            { title: 'Больше всех потратили', list: data.topSpent, tone: 'text-error', sign: '−' },
          ]" :key="block.title">
            <template #header>
              <h2 class="text-lg font-semibold text-highlighted">{{ block.title }}</h2>
            </template>
            <p v-if="!block.list.length" class="text-sm text-muted">Пока никого.</p>
            <ol v-else class="flex flex-col divide-y divide-default">
              <li v-for="(item, index) in block.list" :key="item.viewerId" class="flex items-center justify-between gap-3 py-2">
                <NuxtLink :to="`/admin/viewers/${item.viewerId}`" class="flex min-w-0 items-center gap-3 hover:underline">
                  <span class="w-5 text-sm text-muted tabular-nums">{{ index + 1 }}</span>
                  <span class="truncate font-medium text-highlighted">{{ item.username }}</span>
                </NuxtLink>
                <span class="font-semibold tabular-nums" :class="block.tone">{{ block.sign }}{{ formatNumber(item.amount) }}</span>
              </li>
            </ol>
          </UCard>
        </div>
      </div>
    </template>
  </AdminPage>
</template>
