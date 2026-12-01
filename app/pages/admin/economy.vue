<script setup lang="ts">
// Экономика канала: сколько монет пришло и ушло за период, по дням, по причинам и у кого. Только чтение.
// Итоги считаются по истории операций: изменения монет без строки в истории сюда не попадают.
import type { AdminEconomy, EconomyPeriod, EconomyReportData } from '#shared/economyStats';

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

// Топы ведут на страницы зрителей админки
const reportData = computed<EconomyReportData | null>(() => {
  if (!data.value) return null;
  const link = (list: AdminEconomy['topEarned']) =>
    list.map(({ viewerId, username, amount }) => ({ username, amount, to: `/admin/viewers/${viewerId}` }));
  return { ...data.value, topEarned: link(data.value.topEarned), topSpent: link(data.value.topSpent) };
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

    <EconomyReport v-if="reportData" :data="reportData" />
  </AdminPage>
</template>
