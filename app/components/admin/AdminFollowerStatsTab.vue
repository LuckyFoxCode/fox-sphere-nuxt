<script setup lang="ts">
// Вкладка «Динамика» в разделе «Зрители»: сколько фолловеров было и стало, приходы и отписки за период.
import { FOLLOWER_PERIODS, type AdminFollowerStats, type FollowerPeriod } from '#shared/followers';

const { leaveIfSignedOut } = useAdminApi();
const period = useState<FollowerPeriod>('admin-followers-stats-period', () => '30');
const data = useState<AdminFollowerStats | null>('admin-followers-stats', () => null);
const problem = ref('');
const loading = ref(false);
let latest = 0;

const load = async () => {
  const request = ++latest;
  loading.value = true;
  try {
    const next = await $fetch<AdminFollowerStats>('/api/admin/viewers/followers-stats', {
      query: { period: period.value },
    });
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

const netDelta = computed(() => (data.value ? data.value.endTotal - data.value.startTotal : 0));
const netLabel = computed(() => {
  const d = netDelta.value;
  if (d > 0) return `+${formatNumber(d)}`;
  if (d < 0) return `−${formatNumber(Math.abs(d))}`;
  return '0';
});
const netTone = computed<'success' | 'error' | undefined>(() =>
  netDelta.value > 0 ? 'success' : netDelta.value < 0 ? 'error' : undefined,
);

const DAY_FULL = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });
const firstSnapshotLabel = computed(() =>
  data.value?.firstSnapshotDay ? DAY_FULL.format(new Date(`${data.value.firstSnapshotDay}T00:00:00.000Z`)) : null,
);
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-1" role="group" aria-label="Период">
        <UButton
          v-for="item in FOLLOWER_PERIODS"
          :key="item.id"
          size="lg"
          v-bind="choiceProps(period === item.id)"
          @click="period = item.id"
        >
          {{ item.label }}
        </UButton>
      </div>
      <UButton
        size="lg"
        color="neutral"
        variant="subtle"
        icon="i-lucide-refresh-cw"
        :loading="loading"
        @click="load"
      >
        Обновить
      </UButton>
    </div>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      title="Не удалось загрузить динамику фолловеров"
      :description="problem"
      :actions="[{ label: 'Повторить', icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: load }]"
    />

    <div v-else-if="!data" class="flex flex-col gap-3" aria-busy="true">
      <div class="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <USkeleton v-for="n in 4" :key="n" class="h-24 rounded-lg" />
      </div>
      <USkeleton class="h-72 rounded-lg" />
    </div>

    <template v-else>
      <UAlert
        v-if="!data.lastSyncedAt"
        color="info"
        variant="subtle"
        icon="i-lucide-clock"
        title="Первого снимка фолловеров ещё не было"
        description="Как только бот выполнит первую сверку с Twitch, здесь появятся график роста по датам подписки и дневные снимки."
      />

      <dl class="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4 *:h-full">
        <AdminStatTile
          label="Сейчас фолловеров"
          :value="data.activeFollowersCount"
          :hint="data.lastSyncedAt ? `Сверка: ${formatShortDate(data.lastSyncedAt)}` : undefined"
        />
        <AdminStatTile
          label="Пришло"
          :value="`+${formatNumber(data.gained)}`"
          :tone="data.gained > 0 ? 'success' : undefined"
        />
        <AdminStatTile
          label="Ушло"
          :value="data.lost > 0 ? `−${formatNumber(data.lost)}` : '0'"
          :tone="data.lost > 0 ? 'error' : undefined"
        />
        <AdminStatTile
          label="Изменение"
          :value="netLabel"
          :tone="netTone"
          :hint="`Было ${formatNumber(data.startTotal)} → стало ${formatNumber(data.endTotal)}`"
        />
      </dl>

      <UCard>
        <template #header>
          <h2 class="text-base font-semibold text-highlighted">Фолловеры за период</h2>
        </template>
        <AdminFollowerChart :buckets="data.buckets" :start-total="data.startTotal" :bucket-days="data.bucketDays" />
      </UCard>

      <p class="text-xs text-muted">
        <template v-if="firstSnapshotLabel">
          До {{ firstSnapshotLabel }} график строится по датам подписки нынешних фолловеров (без прошлых отписок).
          Точные отписки и дневные снимки ведутся с {{ firstSnapshotLabel }}.
        </template>
        <template v-else>
          График строится по датам подписки фолловеров и дневным снимкам бота.
        </template>
      </p>
    </template>
  </div>
</template>
