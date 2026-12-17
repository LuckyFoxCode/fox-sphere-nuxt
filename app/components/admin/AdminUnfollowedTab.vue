<script setup lang="ts">
// Вкладка «Отписались» в разделе «Зрители»: фильтры периода (7/30/всё время), поиск по нику и ссылка на профиль.
import {
  FOLLOWER_PERIODS,
  formatFollowDuration,
  type AdminUnfollowedResponse,
  type FollowerPeriod,
} from '#shared/followers';
import { periodStart } from '#shared/viewers';

const PAGE_SIZE = 25;

const { act, leaveIfSignedOut } = useAdminApi();
const data = useState<AdminUnfollowedResponse | null>('admin-unfollowed', () => null);
const period = useState<FollowerPeriod>('admin-unfollowed-period', () => '30');
const query = useState('admin-unfollowed-query', () => '');
const page = useState('admin-unfollowed-page', () => 1);
const problem = ref('');
const loading = ref(false);
const syncing = ref(false);

watch([period, query], () => {
  page.value = 1;
});

const load = async () => {
  loading.value = true;
  try {
    data.value = await $fetch<AdminUnfollowedResponse>('/api/admin/viewers/unfollowed');
    problem.value = '';
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  }
  loading.value = false;
};
onMounted(load);

const syncNow = async () => {
  syncing.value = true;
  if (await act('/api/admin/viewers/sync-followers', undefined, 'Фолловеры сверены с Twitch')) {
    await load();
  }
  syncing.value = false;
};

const selectedDays = computed(() => FOLLOWER_PERIODS.find((p) => p.id === period.value)?.days ?? null);

const inSelectedPeriod = computed(() => {
  const items = data.value?.items ?? [];
  const start = periodStart(selectedDays.value, Date.now());
  return start === null ? items : items.filter((item) => new Date(item.unfollowedAt).getTime() >= start);
});

const found = computed(() => {
  const needle = query.value.trim().replace(/^@/, '').toLowerCase();
  if (!needle) return inSelectedPeriod.value;
  return inSelectedPeriod.value.filter((item) => item.username.toLowerCase().includes(needle));
});

const rows = computed(() => found.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));

const columns = [
  { accessorKey: 'username', header: 'Ник' },
  { accessorKey: 'followedAt', header: 'Подписался' },
  { accessorKey: 'unfollowedAt', header: 'Отписался' },
  { accessorKey: 'duration', header: 'Был с каналом' },
];
</script>

<template>
  <div class="flex flex-col gap-4">
    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      title="Не удалось загрузить список отписавшихся"
      :description="problem"
      :actions="[{ label: 'Повторить', icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: load }]"
    />

    <div v-else-if="!data" class="flex flex-col gap-3" aria-busy="true">
      <div class="grid grid-cols-3 gap-2 sm:gap-3">
        <USkeleton v-for="n in 3" :key="n" class="h-24 rounded-lg" />
      </div>
      <USkeleton class="h-48 rounded-lg" />
    </div>

    <template v-else>
      <UAlert
        v-if="!data.lastSyncedAt"
        color="info"
        variant="subtle"
        icon="i-lucide-clock"
        title="Первого снимка фолловеров ещё не было"
        description="Бот сохранит стартовый список при запуске с включённым BOT_ENABLED=true и будет сверять его с Twitch раз в 30 минут."
      />

      <dl class="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 *:h-full">
        <AdminStatTile label="За период" :value="inSelectedPeriod.length" />
        <AdminStatTile label="Всего отписались" :value="data.items.length" />
        <AdminStatTile
          class="col-span-2 sm:col-span-1"
          label="Сейчас фолловеров"
          :value="data.activeFollowersCount"
          :hint="data.lastSyncedAt ? `Сверка: ${formatShortDate(data.lastSyncedAt)}` : undefined"
        />
      </dl>

      <div class="flex flex-wrap items-center gap-2">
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

        <UInput
          v-model="query"
          type="search"
          icon="i-lucide-search"
          size="lg"
          placeholder="Найти по нику"
          aria-label="Поиск отписавшихся по нику"
          class="w-full sm:max-w-xs"
        />

        <div class="ml-auto flex flex-wrap gap-2">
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

      <UTable
        :data="rows"
        :columns="columns"
        :empty="inSelectedPeriod.length ? 'Никого не нашлось' : 'За выбранный период отписок нет'"
        class="hidden shrink-0 rounded-md border border-default sm:block"
      >
        <template #username-cell="{ row }">
          <div class="flex flex-wrap items-center gap-2">
            <UButton
              v-if="row.original.viewerId !== null"
              :to="`/admin/viewers/${row.original.viewerId}`"
              color="neutral"
              variant="link"
              class="p-0 font-semibold text-highlighted hover:underline"
            >
              {{ row.original.username }}
            </UButton>
            <template v-else>
              <span class="font-semibold text-highlighted">{{ row.original.username }}</span>
              <span class="text-xs text-muted">не писал в чат</span>
            </template>
          </div>
        </template>
        <template #followedAt-cell="{ row }">
          <span class="tabular-nums">{{ formatShortDate(row.original.followedAt) }}</span>
        </template>
        <template #unfollowedAt-cell="{ row }">
          <span class="tabular-nums">{{ formatShortDate(row.original.unfollowedAt) }}</span>
        </template>
        <template #duration-cell="{ row }">
          <span class="tabular-nums text-muted">
            {{ formatFollowDuration(row.original.followedAt, row.original.unfollowedAt) }}
          </span>
        </template>
      </UTable>

      <!-- На телефоне таблица с четырьмя колонками заменяется карточками -->
      <ul class="flex flex-col gap-2 sm:hidden">
        <li v-if="!rows.length" class="py-6 text-center text-sm text-muted">
          {{ inSelectedPeriod.length ? 'Никого не нашлось' : 'За выбранный период отписок нет' }}
        </li>
        <li v-for="item in rows" :key="`${item.username}-${item.unfollowedAt}`">
          <component
            :is="item.viewerId !== null ? 'NuxtLink' : 'div'"
            :to="item.viewerId !== null ? `/admin/viewers/${item.viewerId}` : undefined"
            class="flex min-h-11 flex-col gap-1 rounded-lg border border-default bg-elevated/30 px-4 py-3"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="truncate font-semibold text-highlighted">{{ item.username }}</span>
              <span class="shrink-0 text-xs text-muted tabular-nums">
                {{ formatFollowDuration(item.followedAt, item.unfollowedAt) }}
              </span>
            </div>
            <span v-if="item.viewerId === null" class="text-xs text-muted">не писал в чат</span>
            <div class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted tabular-nums">
              <span>Подписка: {{ formatShortDate(item.followedAt) }}</span>
              <span>Отписка: {{ formatShortDate(item.unfollowedAt) }}</span>
            </div>
          </component>
        </li>
      </ul>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm text-muted">Найдено: {{ formatNumber(found.length) }}.</span>
        <UPagination
          v-if="found.length > PAGE_SIZE"
          v-model:page="page"
          :total="found.length"
          :items-per-page="PAGE_SIZE"
        />
      </div>

      <p class="text-xs text-muted">
        История отписок ведётся с момента первого снимка, бот сверяет список с Twitch раз в 30 минут. Удалённые и
        забаненные аккаунты тоже попадают в этот список.
      </p>
    </template>
  </div>
</template>
