<script setup lang="ts">
// Выбор вида шапки общей сцены `/overlay/scene`: обычный ряд наклеек или минимальная плашка.
import type { HeaderMode } from '#shared/widgets';

const props = defineProps<{ current: HeaderMode | null }>();
const emit = defineEmits<{ changed: [] }>();

const MODES: readonly { value: HeaderMode; label: string; description: string }[] = [
  {
    value: 'full',
    label: 'Обычный',
    description: 'Ряд графитовых наклеек одной высоты: ячейки XP, чип !spin и перекидные цифры таймера.',
  },
  {
    value: 'minimal',
    label: 'Минимальный',
    description: 'Одна тонкая плашка справа сверху, растёт влево при появлении таймера, буста XP и отсчёта до босса.',
  },
];

const { act } = useAdminApi();
const saving = ref<HeaderMode | null>(null);

const choose = async (mode: HeaderMode) => {
  if (mode === props.current || saving.value !== null) return;
  saving.value = mode;
  const label = mode === 'minimal' ? 'минимальный вид' : 'обычный вид';
  if (await act('/api/admin/header-mode', { mode }, `Шапка сцены переключится на ${label} за несколько секунд`)) {
    emit('changed');
  }
  saving.value = null;
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="text-lg font-semibold text-highlighted">Вид шапки сцены</h2>
        <AdminFeatureBadges id="overlay-header-mode" />
      </div>
    </template>

    <div v-if="current === null" class="flex flex-col gap-3">
      <div class="flex gap-2">
        <USkeleton class="h-11 w-28" />
        <USkeleton class="h-11 w-32" />
      </div>
      <USkeleton class="h-4 w-3/4" />
    </div>

    <div v-else class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Вид шапки сцены">
        <UButton
          v-for="item in MODES"
          :key="item.value"
          v-bind="choiceProps(current === item.value)"
          :disabled="saving !== null"
          :loading="saving === item.value"
          @click="choose(item.value)"
        >
          {{ item.label }}
        </UButton>
      </div>

      <p class="text-sm text-muted">
        {{ MODES.find((item) => item.value === current)?.description }}
      </p>

      <p class="text-sm text-muted">
        Действует на общую сцену <code>/overlay/scene</code>. Оверлей в OBS подхватывает смену за несколько секунд без
        перезагрузки.
      </p>
    </div>
  </UCard>
</template>
