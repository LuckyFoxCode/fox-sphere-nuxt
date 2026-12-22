<script setup lang="ts">
// Журнал ошибок: что упало в боте и на сайте. Одинаковые ошибки подряд складываются в одну строку со счётчиком.
// Исправленные или разовые ошибки можно убрать в архив; при повторе ошибка снова появится в открытых.
import {
  isOutdatedErrorVersion,
  type AdminErrorLog,
  type AdminErrorLogRow,
  type ErrorLogView,
  type ErrorSource,
} from '#shared/errorLog';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useHead({ title: 'Журнал · админка' });

const { act, leaveIfSignedOut } = useAdminApi();

const health = ref<{ load: () => Promise<void> } | null>(null);
const log = ref<AdminErrorLog | null>(null);
const problem = ref('');
const view = ref<ErrorLogView>('open');
const filter = ref<'all' | ErrorSource>('all');
const busy = ref(false);
const archivingId = ref<number | null>(null);
const confirmOpen = ref(false);
const opened = ref<Set<number>>(new Set());

const filters: { value: 'all' | ErrorSource; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'bot', label: 'Бот' },
  { value: 'web', label: 'Сайт' },
];
const sourceLabel: Record<ErrorSource, string> = { bot: 'Бот', web: 'Сайт' };

const views = computed<{ value: ErrorLogView; label: string }[]>(() => [
  { value: 'open', label: log.value?.openTotal ? `Открытые (${formatNumber(log.value.openTotal)})` : 'Открытые' },
  { value: 'archived', label: log.value?.archivedTotal ? `Архив (${formatNumber(log.value.archivedTotal)})` : 'Архив' },
  { value: 'all', label: 'Все' },
]);

const emptyText = computed(() => {
  if (view.value === 'archived') return 'Архив пуст.';
  if (view.value === 'open') return 'Открытых ошибок нет.';
  return 'Ошибок нет.';
});

const load = async () => {
  void health.value?.load();
  try {
    const query: Record<string, string> = { view: view.value };
    if (filter.value !== 'all') query.source = filter.value;
    log.value = await $fetch<AdminErrorLog>('/api/admin/logs', { query });
    problem.value = '';
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  }
};
onMounted(load);
watch([view, filter], load);

const toggle = (id: number) => {
  if (opened.value.has(id)) opened.value.delete(id);
  else opened.value.add(id);
};

const setArchived = async (row: AdminErrorLogRow, archived: boolean) => {
  archivingId.value = row.id;
  const done = archived ? 'Запись убрана в архив' : 'Запись возвращена в открытые';
  if (await act(`/api/admin/logs/${row.id}`, { archived }, done)) await load();
  archivingId.value = null;
};

const clear = async () => {
  busy.value = true;
  if (await act('/api/admin/logs/clear', undefined, 'Журнал очищен')) {
    confirmOpen.value = false;
    await load();
  }
  busy.value = false;
};
</script>

<template>
  <AdminPage
    title="Журнал"
    feature="error-log"
    description="Состояние сервисов и ошибки бота и сайта. Если бот упал и сам поднялся, здесь будет запись «fatal». Исправленные можно убрать в архив — если ошибка повторится, она появится снова."
  >
    <AdminHealthStrip ref="health" />

    <UAlert v-if="problem" color="error" variant="subtle" icon="i-lucide-unplug" title="Не удалось загрузить" :description="problem">
      <template #actions>
        <UButton color="neutral" variant="subtle" @click="load">Повторить</UButton>
      </template>
    </UAlert>

    <div v-else-if="!log" class="flex flex-col gap-3">
      <USkeleton v-for="n in 3" :key="n" class="h-20 w-full" />
    </div>

    <template v-else>
      <dl class="grid max-w-xl grid-cols-2 gap-3 *:h-full">
        <AdminStatTile
          label="Открытых"
          :value="log.openTotal"
          :hint="log.archivedTotal > 0 ? `В архиве: ${formatNumber(log.archivedTotal)}` : undefined"
        />
        <AdminStatTile label="За 24 часа" :value="log.last24h" :tone="log.last24h > 0 ? 'error' : 'success'" />
      </dl>

      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1">
            <UButton
              v-for="item of views"
              :key="item.value"
              size="lg"
              v-bind="choiceProps(view === item.value)"
              @click="view = item.value"
            >
              {{ item.label }}
            </UButton>
          </div>
          <div class="flex gap-2">
            <UButton size="lg" color="neutral" variant="subtle" icon="i-lucide-refresh-cw" @click="load">Обновить</UButton>
            <UButton size="lg" color="error" variant="soft" icon="i-lucide-trash-2" :disabled="!log.total" @click="confirmOpen = true">
              Очистить
            </UButton>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1">
          <span class="me-1 text-xs text-muted">Источник:</span>
          <UButton
            v-for="item of filters"
            :key="item.value"
            size="lg"
            v-bind="choiceProps(filter === item.value)"
            @click="filter = item.value"
          >
            {{ item.label }}
          </UButton>
        </div>
      </div>

      <UCard v-if="!log.rows.length">
        <p class="flex items-center gap-2 text-sm text-muted">
          <UIcon name="i-lucide-circle-check" class="size-4 text-success" />
          {{ emptyText }}
        </p>
      </UCard>

      <ul v-else class="flex flex-col gap-3">
        <li v-for="row of log.rows" :key="row.id">
          <UCard :class="row.resolvedAt ? 'opacity-80' : undefined">
            <div class="flex flex-wrap items-center gap-2">
              <UBadge :color="row.level === 'fatal' ? 'error' : 'warning'" variant="subtle">
                {{ row.level === 'fatal' ? 'fatal: бот перезапущен' : 'ошибка' }}
              </UBadge>
              <UBadge color="neutral" variant="subtle">{{ sourceLabel[row.source] }}</UBadge>
              <UBadge v-if="row.count > 1" color="neutral" variant="outline">× {{ formatNumber(row.count) }}</UBadge>
              <UBadge
                v-if="row.version && isOutdatedErrorVersion(row.version, log.currentVersion)"
                color="info"
                variant="subtle"
                icon="i-lucide-history"
              >
                v{{ row.version }} · до обновления
              </UBadge>
              <UBadge v-else-if="row.version" color="neutral" variant="outline">v{{ row.version }}</UBadge>
              <UBadge v-if="row.resolvedAt" color="success" variant="subtle" icon="i-lucide-archive">в архиве</UBadge>
              <span class="ms-auto text-xs text-muted tabular-nums">{{ formatDate(row.lastAt) }}</span>
            </div>
            <p class="mt-2 text-sm font-medium text-highlighted">{{ row.place }}</p>
            <p class="mt-1 text-sm break-words text-muted">{{ row.message }}</p>
            <div class="mt-3 flex flex-wrap items-center gap-2">
              <UButton
                v-if="row.stack"
                size="lg"
                color="neutral"
                variant="ghost"
                :icon="opened.has(row.id) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                @click="toggle(row.id)"
              >
                Подробности
              </UButton>
              <UButton
                class="ms-auto"
                size="lg"
                color="neutral"
                variant="subtle"
                :icon="row.resolvedAt ? 'i-lucide-archive-restore' : 'i-lucide-archive'"
                :loading="archivingId === row.id"
                :disabled="archivingId !== null && archivingId !== row.id"
                @click="setArchived(row, !row.resolvedAt)"
              >
                {{ row.resolvedAt ? 'Вернуть' : 'В архив' }}
              </UButton>
            </div>
            <pre
              v-if="row.stack"
              v-show="opened.has(row.id)"
              class="mt-2 max-h-72 overflow-auto rounded-md bg-elevated p-3 text-xs whitespace-pre-wrap"
            >{{ row.stack }}</pre>
          </UCard>
        </li>
      </ul>
    </template>

    <UModal v-model:open="confirmOpen" title="Очистить журнал?" description="Все записи об ошибках, включая архив, будут удалены. Отменить это нельзя.">
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton size="lg" color="neutral" variant="subtle" :disabled="busy" @click="confirmOpen = false">Отмена</UButton>
          <UButton size="lg" color="error" :loading="busy" @click="clear">Да, очистить</UButton>
        </div>
      </template>
    </UModal>
  </AdminPage>
</template>
