<script setup lang="ts">
// Экономика канала для зрителей: сколько монет в обороте, откуда приходят и куда уходят, кто больше всех получил.
import type { EconomyPeriod, EconomyReportData } from '#shared/economyStats';
import type { PublicEconomy } from '#shared/viewerSite';

definePageMeta({ layout: 'site' });
useHead({ title: 'Экономика' });

const PERIODS: { id: EconomyPeriod; label: string }[] = [
  { id: '7', label: '7 дней' },
  { id: '30', label: '30 дней' },
  { id: 'all', label: 'Всё время' },
];

const period = ref<EconomyPeriod>('30');
const data = ref<PublicEconomy | null>(null);
const problem = ref('');
// Номер последнего запроса: опоздавший ответ другого периода не должен затереть свежий
let latest = 0;

const load = async () => {
  const request = ++latest;
  try {
    const next = await $fetch<PublicEconomy>('/api/public/economy', { query: { period: period.value } });
    if (request !== latest) return;
    data.value = next;
    problem.value = '';
  } catch {
    if (request === latest) problem.value = 'Не удалось загрузить данные. Попробуйте чуть позже.';
  }
};
onMounted(load);
watch(period, load);

// Строка топа ведёт на профиль, кроме скрытого зрителя
const report = computed<EconomyReportData | null>(() => {
  if (!data.value) return null;
  const link = (list: PublicEconomy['topEarned']) =>
    list.map(({ username, hidden, amount }) => ({
      username,
      amount,
      to: hidden ? undefined : `/u/${encodeURIComponent(username)}`,
    }));
  return { ...data.value, topEarned: link(data.value.topEarned), topSpent: link(data.value.topSpent) };
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-xl font-semibold text-highlighted">Экономика</h1>
      <p class="text-sm text-muted">Сколько монет пришло и ушло в канале. Считается по истории операций зрителей.</p>
    </div>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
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
    <EconomyReport v-if="report" :data="report" />
  </div>
</template>
