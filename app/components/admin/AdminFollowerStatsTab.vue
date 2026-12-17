<script setup lang="ts">
// Вкладка «Динамика» в разделе «Зрители»: сколько фолловеров было и стало, приходы и отписки за период.
// Клик по столбику на графике раскрывает под графиком список тех, кто подписался и отписался за этот отрезок.
import {
  FOLLOWER_PERIODS,
  formatFollowDuration,
  type AdminFollowerEvents,
  type AdminFollowerStats,
  type FollowerPeriod,
} from '#shared/followers';

const { act, leaveIfSignedOut } = useAdminApi();
const period = useState<FollowerPeriod>('admin-followers-stats-period', () => '30');
const data = useState<AdminFollowerStats | null>('admin-followers-stats', () => null);
const problem = ref('');
const loading = ref(false);
const syncing = ref(false);
let latest = 0;

const selectedIndex = ref<number | null>(null);
const events = ref<AdminFollowerEvents | null>(null);
const eventsLoading = ref(false);
const eventsProblem = ref('');
let latestEvents = 0;

const clearSelection = () => {
  selectedIndex.value = null;
  events.value = null;
  eventsProblem.value = '';
  eventsLoading.value = false;
  latestEvents += 1;
};

const load = async () => {
  const request = ++latest;
  loading.value = true;
  clearSelection();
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

const syncNow = async () => {
  syncing.value = true;
  if (await act('/api/admin/viewers/sync-followers', undefined, 'Фолловеры сверены с Twitch')) {
    await load();
  }
  syncing.value = false;
};

const selectedBucket = computed(() =>
  selectedIndex.value !== null && data.value ? (data.value.buckets[selectedIndex.value] ?? null) : null,
);

const loadEvents = async (from: string, to: string) => {
  const request = ++latestEvents;
  eventsLoading.value = true;
  eventsProblem.value = '';
  try {
    const res = await $fetch<AdminFollowerEvents>('/api/admin/viewers/followers-events', {
      query: { from, to },
    });
    if (request !== latestEvents) return;
    events.value = res;
  } catch (error) {
    if (request === latestEvents && !(await leaveIfSignedOut(error))) eventsProblem.value = adminErrorText(error);
  }
  if (request === latestEvents) eventsLoading.value = false;
};

const onSelectBucket = (index: number) => {
  if (selectedIndex.value === index) {
    clearSelection();
    return;
  }
  const bucket = data.value?.buckets[index];
  if (!bucket) return;
  selectedIndex.value = index;
  events.value = null;
  void loadEvents(bucket.startDay, bucket.endDay);
};

const retryEvents = () => {
  if (!selectedBucket.value) return;
  void loadEvents(selectedBucket.value.startDay, selectedBucket.value.endDay);
};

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
const formatUtcFull = (day: string): string => DAY_FULL.format(new Date(`${day}T00:00:00.000Z`));
const firstSnapshotLabel = computed(() =>
  data.value?.firstSnapshotDay ? formatUtcFull(data.value.firstSnapshotDay) : null,
);
const selectedRangeLabel = computed(() => {
  if (!selectedBucket.value) return '';
  const { startDay, endDay } = selectedBucket.value;
  return startDay === endDay ? formatUtcFull(startDay) : `${formatUtcFull(startDay)} — ${formatUtcFull(endDay)}`;
});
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
      <div class="flex flex-wrap gap-2">
        <UButton
          size="lg"
          color="neutral"
          variant="subtle"
          icon="i-lucide-cloud-download"
          :loading="syncing"
          @click="syncNow"
        >
          Сверить с Twitch
        </UButton>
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
        <AdminFollowerChart
          :buckets="data.buckets"
          :start-total="data.startTotal"
          :bucket-days="data.bucketDays"
          :selected-index="selectedIndex"
          @select="onSelectBucket"
        />
      </UCard>

      <UCard v-if="selectedBucket">
        <template #header>
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-semibold text-highlighted">{{ selectedRangeLabel }}</h3>
              <p class="text-xs text-muted tabular-nums">
                Всего: <span class="font-medium text-primary">{{ formatNumber(selectedBucket.total) }}</span>
                · Пришло:
                <span class="font-medium" :class="selectedBucket.gained > 0 ? 'text-success' : 'text-muted'">
                  {{ selectedBucket.gained > 0 ? `+${formatNumber(selectedBucket.gained)}` : '0' }}
                </span>
                · Ушло:
                <span class="font-medium" :class="selectedBucket.lost > 0 ? 'text-error' : 'text-muted'">
                  {{ selectedBucket.lost > 0 ? `−${formatNumber(selectedBucket.lost)}` : '0' }}
                </span>
              </p>
            </div>
            <UButton
              color="neutral"
              variant="subtle"
              icon="i-lucide-x"
              aria-label="Закрыть подробности"
              @click="clearSelection"
            />
          </div>
        </template>

        <UAlert
          v-if="eventsProblem"
          color="error"
          variant="subtle"
          icon="i-lucide-unplug"
          title="Не удалось загрузить подробности"
          :description="eventsProblem"
          :actions="[{ label: 'Повторить', icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: retryEvents }]"
        />

        <div v-else-if="eventsLoading || !events" class="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-busy="true">
          <USkeleton v-for="n in 2" :key="n" class="h-28 rounded-lg" />
        </div>

        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-2">
            <h4 class="text-sm font-semibold text-success tabular-nums">
              Подписались ({{ formatNumber(events.followed.length) }})
            </h4>
            <p v-if="!events.followed.length" class="text-sm text-muted">Никто не подписался.</p>
            <ul v-else class="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
              <li
                v-for="person in events.followed"
                :key="`f-${person.username}-${person.followedAt}`"
                class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-default px-3 py-2 text-sm"
              >
                <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                  <UButton
                    v-if="person.viewerId !== null"
                    :to="`/admin/viewers/${person.viewerId}`"
                    color="neutral"
                    variant="link"
                    class="p-0 font-semibold text-highlighted hover:underline"
                  >
                    {{ person.username }}
                  </UButton>
                  <template v-else>
                    <span class="font-semibold text-highlighted">{{ person.username }}</span>
                    <span class="text-xs text-muted">не писал в чат</span>
                  </template>
                </div>
                <span class="text-xs text-muted tabular-nums">{{ formatShortDate(person.followedAt) }}</span>
              </li>
            </ul>
          </div>

          <div class="flex flex-col gap-2">
            <h4 class="text-sm font-semibold text-error tabular-nums">
              Отписались ({{ formatNumber(events.unfollowed.length) }})
            </h4>
            <p v-if="!events.unfollowed.length" class="text-sm text-muted">Никто не отписался.</p>
            <ul v-else class="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
              <li
                v-for="person in events.unfollowed"
                :key="`u-${person.username}-${person.unfollowedAt}`"
                class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-default px-3 py-2 text-sm"
              >
                <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                  <UButton
                    v-if="person.viewerId !== null"
                    :to="`/admin/viewers/${person.viewerId}`"
                    color="neutral"
                    variant="link"
                    class="p-0 font-semibold text-highlighted hover:underline"
                  >
                    {{ person.username }}
                  </UButton>
                  <template v-else>
                    <span class="font-semibold text-highlighted">{{ person.username }}</span>
                    <span class="text-xs text-muted">не писал в чат</span>
                  </template>
                </div>
                <span v-if="person.unfollowedAt" class="text-xs text-muted tabular-nums">
                  был {{ formatFollowDuration(person.followedAt, person.unfollowedAt) }}
                </span>
              </li>
            </ul>
          </div>
        </div>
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
