<script setup lang="ts">
// Карточка списка задач эфира (Focus / Task Checklist, widget:task): до 5 строк с галочками.
// На десктопе — две колонки: слева поле добавления и быстрые действия, справа сам чеклист.
// В чат из пульта бот не пишет; в чате — !task, !settask <текст|clear> и !done [номер].
import type { AdminStreamState } from '#shared/admin';
import { TASK_ITEMS_MAX, TASK_TITLE_MAX, summarizeTasks } from '#shared/task';

const props = defineProps<{ state: AdminStreamState | null }>();
const emit = defineEmits<{ changed: [] }>();

const { act } = useAdminApi();
const draft = ref('');
const busy = ref(false);

const list = computed(() => props.state?.task ?? null);
const items = computed(() => list.value?.items ?? []);
const summary = computed(() => summarizeTasks(list.value));
const isFull = computed(() => items.value.length >= TASK_ITEMS_MAX);
const trimmedDraft = computed(() => draft.value.trim());
const canAdd = computed(() => Boolean(props.state) && !busy.value && !isFull.value && trimmedDraft.value.length > 0);

const send = async (body: Record<string, unknown>, message: string): Promise<boolean> => {
  busy.value = true;
  const ok = await act('/api/admin/stream/task', body, message);
  if (ok) emit('changed');
  busy.value = false;
  return ok;
};

const addTask = async () => {
  if (!canAdd.value) return;
  if (await send({ action: 'add', title: trimmedDraft.value }, 'Задача добавлена')) {
    draft.value = '';
  }
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-lg font-semibold text-highlighted">Задачи эфира</h2>
          <AdminFeatureBadges id="widget:task" />
        </div>
        <UBadge
          v-if="summary.total > 0 && summary.allDone"
          color="info"
          variant="subtle"
          size="lg"
          icon="i-lucide-check-circle-2"
          class="tabular-nums"
        >
          все готовы · {{ summary.done }}/{{ summary.total }}
        </UBadge>
        <UBadge
          v-else-if="summary.total > 0"
          color="success"
          variant="subtle"
          size="lg"
          icon="i-lucide-list-todo"
          class="tabular-nums"
        >
          готово {{ summary.done }} из {{ summary.total }}
        </UBadge>
        <UBadge v-else color="neutral" variant="subtle" size="lg">список пуст</UBadge>
      </div>
    </template>

    <div class="grid gap-5 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
      <!-- Левая колонка: ввод новой задачи и управление списком -->
      <div class="flex flex-col gap-3">
        <UFormField label="Новая задача" :hint="`${items.length} из ${TASK_ITEMS_MAX}`">
          <div class="flex items-center gap-2">
            <UInput
              v-model="draft"
              :maxlength="TASK_TITLE_MAX"
              :disabled="!state || isFull"
              :placeholder="isFull ? 'Список заполнен (макс. 5)' : 'Например: Починить баг с боссом'"
              size="lg"
              class="min-w-0 flex-1"
              @keyup.enter="addTask"
            />
            <UButton
              size="lg"
              icon="i-lucide-plus"
              :disabled="!canAdd"
              :loading="busy"
              class="shrink-0"
              @click="addTask"
            >
              Добавить
            </UButton>
          </div>
        </UFormField>

        <div class="flex flex-wrap gap-2">
          <UButton
            size="lg"
            color="neutral"
            variant="subtle"
            icon="i-lucide-check-check"
            :disabled="busy || summary.done === 0"
            @click="send({ action: 'clearDone' }, 'Готовые задачи убраны')"
          >
            Убрать готовые
          </UButton>
          <UButton
            size="lg"
            color="error"
            variant="soft"
            icon="i-lucide-trash-2"
            :disabled="busy || summary.total === 0"
            @click="send({ action: 'clear' }, 'Список очищен')"
          >
            Очистить всё
          </UButton>
        </div>

        <p class="text-sm text-muted">
          На <code>/overlay/scene</code> виден весь список, на <code>chatting</code> и <code>brb</code> — текущая задача и прогресс. В чате: <code>!settask</code>, <code>!done</code> и <code>!task</code>.
        </p>
      </div>

      <!-- Правая колонка: чеклист -->
      <div
        v-if="items.length === 0"
        class="flex min-h-28 items-center justify-center rounded-lg border border-dashed border-default px-4 py-6 text-center text-sm text-muted"
      >
        Добавьте первую задачу слева или командой <code>!settask</code> в чате.
      </div>

      <ul v-else class="divide-y divide-default overflow-hidden rounded-lg border border-default">
        <li
          v-for="(item, idx) in items"
          :key="item.id"
          class="flex items-center gap-3 px-3 py-2.5"
          :class="idx === summary.activeIndex ? 'bg-elevated/50' : ''"
        >
          <button
            type="button"
            role="checkbox"
            class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border transition"
            :class="
              item.done
                ? 'border-success/60 bg-success/15 text-success'
                : 'border-accented bg-default text-transparent hover:border-highlighted'
            "
            :aria-label="item.done ? `Вернуть «${item.title}» в работу` : `Отметить «${item.title}» выполненной`"
            :aria-checked="item.done"
            :disabled="busy"
            @click="send({ action: 'toggle', id: item.id, done: !item.done }, item.done ? 'Задача возвращена в работу' : 'Задача выполнена')"
          >
            <UIcon name="i-lucide-check" class="size-4" />
          </button>

          <div class="flex min-w-0 flex-1 items-center gap-2">
            <span class="w-4 shrink-0 text-xs text-muted tabular-nums">{{ idx + 1 }}.</span>
            <span
              class="min-w-0 truncate text-sm"
              :class="item.done ? 'text-muted line-through' : 'font-medium text-highlighted'"
            >
              {{ item.title }}
            </span>
            <UBadge
              v-if="!item.done && idx === summary.activeIndex"
              color="success"
              variant="subtle"
              size="sm"
              class="hidden shrink-0 sm:inline-flex"
            >
              текущая
            </UBadge>
          </div>

          <div class="flex shrink-0 items-center gap-1">
            <UButton
              size="xs"
              color="neutral"
              variant="ghost"
              icon="i-lucide-arrow-up"
              aria-label="Поднять выше"
              :disabled="busy || idx === 0"
              @click="send({ action: 'move', id: item.id, direction: 'up' }, 'Порядок обновлён')"
            />
            <UButton
              size="xs"
              color="neutral"
              variant="ghost"
              icon="i-lucide-arrow-down"
              aria-label="Опустить ниже"
              :disabled="busy || idx === items.length - 1"
              @click="send({ action: 'move', id: item.id, direction: 'down' }, 'Порядок обновлён')"
            />
            <UButton
              size="xs"
              color="error"
              variant="ghost"
              icon="i-lucide-x"
              aria-label="Удалить задачу"
              :disabled="busy"
              @click="send({ action: 'remove', id: item.id }, 'Задача удалена')"
            />
          </div>
        </li>
      </ul>
    </div>
  </UCard>
</template>
