<script setup lang="ts">
// Страница зрителя: шапка с ником и уровнем, главные числа и вкладки (монеты, ачивки, герои, стрики). Только чтение.
// Адрес по номеру в базе, а не по нику: ник зритель может сменить.
import {
  coinTotals,
  type AdminViewerDetails,
} from '#shared/viewers';
import { formatFollowDuration } from '#shared/followers';
import { getLevelRange } from '#shared/xp';
import { getRankConfigByLevel } from '~/utils/chat/rankTitles';

definePageMeta({ layout: 'admin', middleware: 'admin' });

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

// Три факта плашками под ником. Стример и бот — не зрители, фолловинг для них не показываем
type Fact = { icon: string; label: string; value: string; hint: string; tone: 'default' | 'success' | 'error' | 'muted' };
const facts = computed<Fact[]>(() => {
  if (!details.value) return [];
  const { createdAt, lastXpAt, isFollower, followedAt, isStreamer, isBot } = details.value.viewer;
  const items: Fact[] = [
    { icon: 'i-lucide-calendar-plus', label: 'В базе с', value: formatDate(createdAt), hint: '', tone: 'default' },
    { icon: 'i-lucide-message-circle', label: 'Последний XP', value: formatDate(lastXpAt), hint: '', tone: 'default' },
  ];
  if (isStreamer || isBot) return items;
  if (isFollower) items.push({ icon: 'i-lucide-heart', label: 'Фолловит с', value: formatDate(followedAt), hint: '', tone: 'success' });
  else if (details.value.unfollowed) {
    const { followedAt: from, unfollowedAt: to } = details.value.unfollowed;
    items.push({
      icon: 'i-lucide-heart-off',
      label: 'Отписался',
      value: formatShortDate(to),
      hint: `Был с каналом ${formatFollowDuration(from, to)} (подписка: ${formatDate(from)})`,
      tone: 'error',
    });
  } else if (isFollower === false) {
    items.push({ icon: 'i-lucide-heart-off', label: 'Фолловинг', value: 'Не фолловит', hint: '', tone: 'muted' });
  }
  // Статус неизвестен: причина (бот выключен и т. п.) в подсказке
  else {
    items.push({
      icon: 'i-lucide-heart-off',
      label: 'Фолловинг',
      value: 'Неизвестно',
      hint: details.value.followersProblem || 'Бот не ответил.',
      tone: 'muted',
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
            <ViewerAvatar :src="details.avatar" :name="details.viewer.username" />
            <div class="min-w-0">
              <h1 class="truncate text-3xl font-semibold text-highlighted">{{ details.viewer.username }}</h1>
              <AdminViewerBadges class="mt-1" :viewer="details.viewer" />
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

        <ul class="mt-5 grid gap-3 border-t border-default pt-4 sm:grid-cols-3">
          <li v-for="fact in facts" :key="fact.label" class="flex items-center gap-3 rounded-lg bg-elevated/50 px-3 py-2.5">
            <UIcon
              :name="fact.icon"
              class="size-5 shrink-0"
              :class="
                fact.tone === 'success'
                  ? 'text-success'
                  : fact.tone === 'error'
                    ? 'text-error'
                    : fact.tone === 'muted'
                      ? 'text-muted'
                      : 'text-primary'
              "
            />
            <UTooltip :text="fact.hint" :disabled="!fact.hint">
              <div class="min-w-0" :class="fact.hint && 'cursor-help'">
                <div class="text-xs text-muted">{{ fact.label }}</div>
                <div class="truncate text-base font-semibold text-highlighted tabular-nums">{{ fact.value }}</div>
              </div>
            </UTooltip>
          </li>
        </ul>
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

      <ViewerCoins v-if="tab === 'coins'" :key="now" :history="details.history" :coins="details.viewer.coins" />
      <AdminViewerAchievements v-else-if="tab === 'achievements'" :counters="details.counters" />

      <AdminViewerHeroes v-else-if="tab === 'heroes'" :heroes="details.heroes" />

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
