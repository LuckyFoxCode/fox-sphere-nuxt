<script setup lang="ts">
// Карточка счётчика эфира (Stream Counter, widget:counter) в пульте /admin.
// Одна акцентная кнопка (primary) — «+1» для быстрого нажатия во время стрима.
// В чат из пульта бот не пишет; в чате — !count, !count+ и !count-.
import type { AdminStreamState } from '#shared/admin';
import { COUNTER_LABEL_MAX, COUNTER_MAX, COUNTER_MIN } from '#shared/counter';

const props = defineProps<{ state: AdminStreamState | null }>();
const emit = defineEmits<{ changed: [] }>();

const { act } = useAdminApi();
const counter = computed(() => props.state?.counter ?? null);
const labelDraft = ref('');
const valueDraft = ref('');
const busy = ref(false);
const showSettings = ref(false);

const trimmedLabel = computed(() => labelDraft.value.trim());
const canSaveLabel = computed(() => Boolean(props.state) && !busy.value && trimmedLabel.value.length > 0);
const parsedValueDraft = computed(() => {
  const raw = String(valueDraft.value ?? '').trim();
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isInteger(num) && num >= COUNTER_MIN && num <= COUNTER_MAX ? num : null;
});
const canSaveValue = computed(() => Boolean(props.state) && !busy.value && parsedValueDraft.value !== null);

const send = async (body: Record<string, unknown>, message: string): Promise<boolean> => {
  busy.value = true;
  const ok = await act('/api/admin/stream/counter', body, message);
  if (ok) emit('changed');
  busy.value = false;
  return ok;
};

const saveLabel = async () => {
  if (!canSaveLabel.value) return;
  if (await send({ action: 'set', label: trimmedLabel.value }, 'Подпись счётчика обновлена')) {
    labelDraft.value = '';
  }
};

const saveValue = async () => {
  if (!canSaveValue.value || parsedValueDraft.value === null) return;
  if (await send({ action: 'set', value: parsedValueDraft.value }, 'Значение счётчика обновлено')) {
    valueDraft.value = '';
  }
};

const step = (delta: number) => {
  const msg = delta > 0 ? `+${delta}` : `${delta}`;
  return send({ action: 'step', delta }, `Счётчик: ${msg}`);
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-lg font-semibold text-highlighted">Счётчик эфира</h2>
          <AdminFeatureBadges id="widget:counter" />
        </div>
        <UBadge
          v-if="counter"
          color="success"
          variant="subtle"
          size="lg"
          icon="i-lucide-hash"
          class="tabular-nums"
        >
          {{ counter.label }} · {{ formatNumber(counter.value) }}
        </UBadge>
        <UBadge v-else color="neutral" variant="subtle" size="lg">скрыт</UBadge>
      </div>
    </template>

    <div class="flex flex-col gap-4">
      <!-- Крупное число и быстрые кнопки -->
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-default bg-elevated/40 px-4 py-3">
        <div class="min-w-0">
          <p class="truncate text-xs text-muted">{{ counter ? counter.label : 'Не задан' }}</p>
          <p class="text-[28px] leading-tight font-semibold tabular-nums" :class="counter ? 'text-highlighted' : 'text-muted'">
            {{ counter ? formatNumber(counter.value) : '0' }}
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <UButton
            size="lg"
            color="neutral"
            variant="subtle"
            icon="i-lucide-minus"
            aria-label="Уменьшить на 1"
            :disabled="!state || busy || !counter || counter.value <= COUNTER_MIN"
            @click="step(-1)"
          >
            1
          </UButton>
          <UButton
            size="lg"
            color="primary"
            icon="i-lucide-plus"
            aria-label="Увеличить на 1"
            :disabled="!state || busy || (counter ? counter.value >= COUNTER_MAX : false)"
            :loading="busy"
            @click="step(1)"
          >
            1
          </UButton>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-sm text-muted">
          На <code>scene</code> и <code>chatting</code>. В чате: <code>!count</code>, <code>!count+</code> и <code>!count-</code>.
        </p>
        <UButton
          color="neutral"
          variant="ghost"
          size="md"
          :icon="showSettings ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          @click="showSettings = !showSettings"
        >
          {{ showSettings ? 'Скрыть настройки' : 'Настройки' }}
        </UButton>
      </div>

      <!-- Подпись, точное число, сброс и скрытие -->
      <div v-show="showSettings" class="flex flex-col gap-3 border-t border-default pt-3">
        <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)]">
          <UFormField label="Подпись">
            <div class="flex items-center gap-2">
              <UInput
                v-model="labelDraft"
                :maxlength="COUNTER_LABEL_MAX"
                :disabled="!state"
                :placeholder="counter ? counter.label : 'Например: Смерти, баги, кофе'"
                size="lg"
                class="min-w-0 flex-1"
                @keyup.enter="saveLabel"
              />
              <UButton
                size="lg"
                color="neutral"
                variant="subtle"
                :disabled="!canSaveLabel"
                class="shrink-0"
                @click="saveLabel"
              >
                Задать
              </UButton>
            </div>
          </UFormField>

          <UFormField label="Число">
            <div class="flex items-center gap-2">
              <UInput
                v-model="valueDraft"
                inputmode="numeric"
                :disabled="!state"
                :placeholder="counter ? String(counter.value) : '0'"
                size="lg"
                class="min-w-0 flex-1 tabular-nums"
                @keyup.enter="saveValue"
              />
              <UButton
                size="lg"
                color="neutral"
                variant="subtle"
                :disabled="!canSaveValue"
                class="shrink-0"
                @click="saveValue"
              >
                OK
              </UButton>
            </div>
          </UFormField>
        </div>

        <div class="flex flex-wrap gap-2">
          <UButton
            size="lg"
            color="neutral"
            variant="subtle"
            icon="i-lucide-rotate-ccw"
            :disabled="!state || busy || !counter || counter.value === 0"
            @click="send({ action: 'reset' }, 'Счётчик сброшен на 0')"
          >
            Сброс
          </UButton>
          <UButton
            size="lg"
            color="error"
            variant="soft"
            icon="i-lucide-eye-off"
            :disabled="!state || busy || !counter"
            @click="send({ action: 'clear' }, 'Счётчик скрыт')"
          >
            Скрыть
          </UButton>
        </div>
      </div>
    </div>
  </UCard>
</template>
