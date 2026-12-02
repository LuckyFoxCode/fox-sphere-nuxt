<script setup lang="ts">
// Журнал ошибок: что упало в боте и на сайте. Одинаковые ошибки подряд складываются в одну строку со счётчиком.
import type { AdminErrorLog, ErrorSource } from '#shared/errorLog';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useHead({ title: 'Журнал · админка' });

const { act, leaveIfSignedOut } = useAdminApi();

const health = ref<{ load: () => Promise<void> } | null>(null);
const log = ref<AdminErrorLog | null>(null);
const problem = ref('');
const filter = ref<'all' | ErrorSource>('all');
const busy = ref(false);
const confirmOpen = ref(false);
const opened = ref<Set<number>>(new Set());

const filters: { value: 'all' | ErrorSource; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'bot', label: 'Бот' },
  { value: 'web', label: 'Сайт' },
];
const sourceLabel: Record<ErrorSource, string> = { bot: 'Бот', web: 'Сайт' };

const load = async () => {
  void health.value?.load();
  try {
    const query = filter.value === 'all' ? {} : { source: filter.value };
    log.value = await $fetch<AdminErrorLog>('/api/admin/logs', { query });
    problem.value = '';
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  }
};
onMounted(load);
watch(filter, load);

const toggle = (id: number) => {
  if (opened.value.has(id)) opened.value.delete(id);
  else opened.value.add(id);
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
    description="Состояние сервисов и ошибки бота и сайта. Если бот упал и сам поднялся, здесь будет запись «fatal». Хранится 30 дней."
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
      <dl class="grid grid-cols-2 gap-3 *:h-full">
        <AdminStatTile label="Всего записей" :value="log.total" />
        <AdminStatTile label="За 24 часа" :value="log.last24h" :tone="log.last24h > 0 ? 'error' : 'success'" />
      </dl>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex gap-1">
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
        <div class="flex gap-2">
          <UButton size="lg" color="neutral" variant="subtle" icon="i-lucide-refresh-cw" @click="load">Обновить</UButton>
          <UButton size="lg" color="error" variant="soft" icon="i-lucide-trash-2" :disabled="!log.total" @click="confirmOpen = true">
            Очистить
          </UButton>
        </div>
      </div>

      <UCard v-if="!log.rows.length">
        <p class="flex items-center gap-2 text-sm text-muted">
          <UIcon name="i-lucide-circle-check" class="size-4 text-success" />
          Ошибок нет.
        </p>
      </UCard>

      <ul v-else class="flex flex-col gap-3">
        <li v-for="row of log.rows" :key="row.id">
          <UCard>
            <div class="flex flex-wrap items-center gap-2">
              <UBadge :color="row.level === 'fatal' ? 'error' : 'warning'" variant="subtle">
                {{ row.level === 'fatal' ? 'fatal: бот перезапущен' : 'ошибка' }}
              </UBadge>
              <UBadge color="neutral" variant="subtle">{{ sourceLabel[row.source] }}</UBadge>
              <UBadge v-if="row.count > 1" color="neutral" variant="outline">× {{ formatNumber(row.count) }}</UBadge>
              <span class="ms-auto text-xs text-muted tabular-nums">{{ formatDate(row.lastAt) }}</span>
            </div>
            <p class="mt-2 text-sm font-medium text-highlighted">{{ row.place }}</p>
            <p class="mt-1 text-sm break-words text-muted">{{ row.message }}</p>
            <template v-if="row.stack">
              <UButton
                class="mt-2"
                size="lg"
                color="neutral"
                variant="ghost"
                :icon="opened.has(row.id) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                @click="toggle(row.id)"
              >
                Подробности
              </UButton>
              <pre v-show="opened.has(row.id)" class="mt-2 max-h-72 overflow-auto rounded-md bg-elevated p-3 text-xs whitespace-pre-wrap">{{ row.stack }}</pre>
            </template>
          </UCard>
        </li>
      </ul>
    </template>

    <UModal v-model:open="confirmOpen" title="Очистить журнал?" description="Все записи об ошибках будут удалены. Отменить это нельзя.">
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton size="lg" color="neutral" variant="subtle" :disabled="busy" @click="confirmOpen = false">Отмена</UButton>
          <UButton size="lg" color="error" :loading="busy" @click="clear">Да, очистить</UButton>
        </div>
      </template>
    </UModal>
  </AdminPage>
</template>
