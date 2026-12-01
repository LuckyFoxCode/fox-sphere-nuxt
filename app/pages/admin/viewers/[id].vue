<script setup lang="ts">
// Страница зрителя: шапка с ником и уровнем, главные числа и вкладки (монеты, ачивки, герои, стрики). Только чтение.
// Адрес по номеру в базе, а не по нику: ник зритель может сменить.
import {
  COIN_PERIODS,
  COIN_REASON_GROUPS,
  COIN_REASONS,
  coinReasonGroup,
  coinTotals,
  inPeriod,
  periodStart,
  withBalances,
  type AdminViewerDetails,
  type CoinPeriodId,
  type CoinReasonGroupId,
} from '#shared/viewers';
import { getLevelRange } from '#shared/xp';
import { getRankConfigByLevel } from '~/utils/chat/ranks';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const PAGE_SIZE = 30;

const route = useRoute();
const { leaveIfSignedOut } = useAdminApi();
const details = ref<AdminViewerDetails | null>(null);
const problem = ref('');
const loading = ref(false);
// Момент, от которого считаются периоды графика; обновляется вместе с данными
const now = ref(Date.now());

const load = async () => {
  loading.value = true;
  try {
    const id = encodeURIComponent(String(route.params.id));
    details.value = await $fetch<AdminViewerDetails>(`/api/admin/viewers/${id}`);
    problem.value = '';
    now.value = Date.now();
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  }
  loading.value = false;
};
onMounted(load);

// В названии вкладки ник: зрителей можно открыть в нескольких вкладках
useHead({
  title: () => (details.value ? `${details.value.viewer.username} · Админка` : 'Админка · fox-sphere'),
});

const crumbs = computed(() => [
  { label: 'Зрители', icon: 'i-lucide-users', to: '/admin/viewers' },
  { label: details.value?.viewer.username ?? 'Зритель' },
]);

const level = computed(() => {
  if (!details.value) return null;
  const { lvl, xp } = details.value.viewer;
  const { startXp, maxXp } = getLevelRange(lvl);
  const size = maxXp - startXp;
  const done = Math.min(Math.max(xp - startXp, 0), size);
  return { done, size, rank: getRankConfigByLevel(lvl).rankTitle };
});

// Одна строка фактов под ником. Стример и бот — не зрители, фолловинг для них не показываем
const facts = computed(() => {
  if (!details.value) return [];
  const { createdAt, lastXpAt, isFollower, followedAt, isStreamer, isBot } = details.value.viewer;
  const items = [
    { icon: 'i-lucide-calendar-plus', text: `В базе с ${formatDate(createdAt)}`, hint: '' },
    { icon: 'i-lucide-message-circle', text: `Последний XP: ${formatDate(lastXpAt)}`, hint: '' },
  ];
  if (isStreamer || isBot) return items;
  if (isFollower) items.push({ icon: 'i-lucide-heart', text: `Фолловит с ${formatDate(followedAt)}`, hint: '' });
  else if (isFollower === false) items.push({ icon: 'i-lucide-heart-off', text: 'Не фолловит', hint: '' });
  // Статус неизвестен: причина (бот выключен и т. п.) в подсказке, а не отдельной плашкой на всю ширину
  else {
    items.push({
      icon: 'i-lucide-heart-off',
      text: 'Фолловинг неизвестен',
      hint: details.value.followersProblem || 'Бот не ответил.',
    });
  }
  return items;
});

const totals = computed(() => coinTotals(details.value?.history ?? []));
const rouletteNet = computed(() => (details.value?.totalWin ?? 0) - (details.value?.totalLoss ?? 0));
const signed = (value: number): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value))}`;

// Главные числа сверху, остальное мелкой строкой: монеты важнее золотого пива
const secondary = computed(() => {
  const data = details.value;
  if (!data) return [];
  return [
    ['Всего XP', data.viewer.xp],
    ['XP за неделю (лотерея)', data.xpThisWeek],
    ['Лучший стрик', data.counters.bestStreak],
    ['Золотое пиво', data.goldenBeers],
  ] as const;
});

// Вкладка хранится в адресе: ссылку на «Ачивки» зрителя можно отправить
const router = useRouter();
const tabs = computed(() => [
  { label: 'Монеты', icon: 'i-lucide-coins', value: 'coins', badge: details.value?.history.length },
  { label: 'Ачивки', icon: 'i-lucide-award', value: 'achievements' },
  { label: 'Герои', icon: 'i-lucide-swords', value: 'heroes', badge: details.value?.heroes.length },
  { label: 'Стрики', icon: 'i-lucide-flame', value: 'streaks', badge: details.value?.streaks.length },
]);
const tab = computed({
  get: () => {
    const asked = String(route.query.tab ?? '');
    return tabs.value.some((item) => item.value === asked) ? asked : 'coins';
  },
  set: (value: string) => {
    void router.replace({ query: { ...route.query, tab: value } });
  },
});

// Вкладка «Монеты»: период для графика и таблицы, фильтр таблицы по группе причин
const periodId = ref<CoinPeriodId>('30');
const group = ref<CoinReasonGroupId | 'all'>('all');
const period = computed(() => COIN_PERIODS.find((item) => item.id === periodId.value)!);

const balances = computed(() => withBalances(details.value?.history ?? [], details.value?.viewer.coins ?? 0));
const periodRecords = computed(() => inPeriod(balances.value, period.value.days, now.value));
// Баланс до первой операции периода: после самой старой операции периода минус её сумма
const startBalance = computed(() => {
  const oldest = periodRecords.value.at(-1);
  return oldest ? oldest.balanceAfter - oldest.amount : (details.value?.viewer.coins ?? 0);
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
  <AdminPage :title="details?.viewer.username ?? 'Зритель'">
    <template #title>
      <UBreadcrumb :items="crumbs" />
    </template>

    <UAlert v-if="problem" color="error" variant="subtle" icon="i-lucide-unplug" :title="problem" />
    <p v-else-if="!details" class="text-muted">Загрузка…</p>

    <template v-if="details && level">
      <UCard>
        <div class="flex flex-col gap-5 lg:flex-row lg:items-center">
          <div class="flex min-w-0 items-center gap-4">
            <div
              class="flex size-[4.5rem] shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-3xl font-bold text-primary ring-1 ring-primary/30"
              aria-hidden="true"
            >
              {{ details.viewer.username.slice(0, 1).toUpperCase() }}
            </div>
            <div class="min-w-0">
              <h1 class="truncate text-3xl font-semibold text-highlighted">{{ details.viewer.username }}</h1>
              <AdminViewerBadges class="mt-1" :viewer="details.viewer" />
              <ul class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                <li v-for="fact in facts" :key="fact.text" class="flex items-center gap-1.5">
                  <UIcon :name="fact.icon" class="size-4" />
                  <UTooltip v-if="fact.hint" :text="fact.hint">
                    <span class="cursor-help underline decoration-dotted underline-offset-4">{{ fact.text }}</span>
                  </UTooltip>
                  <span v-else>{{ fact.text }}</span>
                </li>
              </ul>
            </div>
          </div>

          <div class="flex min-w-0 flex-1 items-start gap-3 lg:ml-auto lg:w-96 lg:shrink-0">
            <div class="flex-1">
              <div class="text-lg font-semibold whitespace-nowrap text-highlighted">Уровень {{ details.viewer.lvl }} · {{ level.rank }}</div>
              <UProgress class="my-2" :model-value="level.done" :max="level.size" />
              <div class="text-sm text-muted tabular-nums">
                {{ formatNumber(level.done) }} / {{ formatNumber(level.size) }} XP до следующего
              </div>
            </div>
            <UButton
              color="neutral"
              variant="subtle"
              icon="i-lucide-refresh-cw"
              aria-label="Обновить"
              :loading="loading"
              @click="load"
            />
          </div>
        </div>
      </UCard>

      <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStatTile label="Монеты сейчас" :value="details.viewer.coins" />
        <AdminStatTile
          label="Заработано"
          :value="signed(totals.earned)"
          tone="success"
          hint="по истории операций"
        />
        <AdminStatTile
          label="Потрачено"
          :value="signed(-totals.spent)"
          tone="error"
          hint="по истории операций"
        />
        <AdminStatTile
          label="Рулетка: итог"
          :value="signed(rouletteNet)"
          :tone="rouletteNet > 0 ? 'success' : rouletteNet < 0 ? 'error' : undefined"
          :hint="`${formatNumber(details.spinsCount)} спинов · выиграно ${formatNumber(details.totalWin)}, проиграно ${formatNumber(details.totalLoss)}`"
        />
      </dl>

      <dl class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <div v-for="[label, value] in secondary" :key="label" class="flex gap-1.5">
          <dt>{{ label }}:</dt>
          <dd class="font-semibold text-highlighted tabular-nums">{{ formatNumber(value) }}</dd>
        </div>
      </dl>

      <UTabs v-model="tab" :items="tabs" :content="false" variant="link" :ui="{ root: 'items-start', list: 'w-fit', trigger: 'grow-0 px-4' }" />

      <div v-if="tab === 'coins'" class="flex flex-col gap-4">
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

      <AdminViewerAchievements v-else-if="tab === 'achievements'" :counters="details.counters" />

      <UCard v-else-if="tab === 'heroes'">
        <template #header>
          <h2 class="text-lg font-semibold text-highlighted">Герои</h2>
        </template>
        <div v-if="details.heroes.length" class="flex flex-wrap gap-2">
          <UBadge
            v-for="hero in details.heroes"
            :key="hero.id"
            :color="hero.active ? 'primary' : 'neutral'"
            :variant="hero.active ? 'solid' : 'subtle'"
            size="lg"
          >
            {{ hero.name }}, ур. {{ hero.level }}{{ hero.active ? ' (надет)' : '' }}
          </UBadge>
        </div>
        <p v-else class="text-sm text-muted">Героев пока нет.</p>
      </UCard>

      <UCard v-else>
        <template #header>
          <h2 class="text-lg font-semibold text-highlighted">Стрики просмотров</h2>
        </template>
        <ul v-if="details.streaks.length" class="max-h-96 divide-y divide-default overflow-y-auto">
          <li v-for="streak in details.streaks" :key="streak.value" class="flex justify-between gap-3 py-2">
            <span class="font-semibold tabular-nums">Стримов подряд: {{ streak.value }}</span>
            <span class="text-sm text-muted">{{ formatDate(streak.createdAt) }}</span>
          </li>
        </ul>
        <p v-else class="text-sm text-muted">Наград за стрик ещё не было.</p>
      </UCard>
    </template>
  </AdminPage>
</template>
