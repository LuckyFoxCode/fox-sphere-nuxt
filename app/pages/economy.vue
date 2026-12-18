<script setup lang="ts">
// Экономика канала для зрителей: сколько монет в обороте, откуда приходят и куда уходят, кто больше всех получил.
import type { EconomyPeriod, EconomyReportData } from '#shared/economyStats';
import type { PublicEconomy } from '#shared/viewerSite';

definePageMeta({ layout: 'site' });
const { t, locale } = useSiteI18n();
useHead({ title: () => t.value.economy.title });

const PERIODS: EconomyPeriod[] = ['7', '30', 'all'];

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
    if (request === latest) problem.value = 'loadError';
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
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.economy.title }}</h1>
      <p class="text-sm text-muted">{{ t.economy.subtitle }}</p>
    </div>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      :description="t.economy.loadError"
      :actions="[{ label: t.economy.retry, icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: load }]"
    />

    <div class="flex flex-wrap gap-2" role="group" :aria-label="t.economy.periodAria">
      <UButton v-for="item in PERIODS" :key="item" v-bind="choiceProps(period === item)" @click="period = item">
        {{ t.economy.periods[item] }}
      </UButton>
    </div>

    <div v-if="!data && !problem" class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy="true">
      <USkeleton v-for="n in 4" :key="n" class="h-24 rounded-lg" />
    </div>
    <EconomyReport v-if="report" :data="report" :locale="locale" />
  </div>
</template>
