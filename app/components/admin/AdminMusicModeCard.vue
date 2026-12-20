<script setup lang="ts">
// Выбор вида плеера музыки: обычная карточка по ширине чата или компактная плашка в одну строку.
import type { MusicMode } from '#shared/widgets';

const props = defineProps<{ current: MusicMode | null }>();
const emit = defineEmits<{ changed: [] }>();

const MODES: readonly { value: MusicMode; label: string; description: string }[] = [
  {
    value: 'full',
    label: 'Обычный',
    description: 'Графитовая карточка шириной с чат: обложка, статус заказа, название с бегущей строкой и 28 ячеек прогресса.',
  },
  {
    value: 'minimal',
    label: 'Минимальный',
    description: 'Тонкая плашка в одну строку высотой с минимальную шапку: мини-обложка, трек, один правый статус и полоса прогресса снизу.',
  },
];

const { act } = useAdminApi();
const saving = ref<MusicMode | null>(null);

const choose = async (mode: MusicMode) => {
  if (mode === props.current || saving.value !== null) return;
  saving.value = mode;
  const label = mode === 'minimal' ? 'минимальный вид' : 'обычный вид';
  if (await act('/api/admin/music-mode', { mode }, `Плеер переключится на ${label} за несколько секунд`)) {
    emit('changed');
  }
  saving.value = null;
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="text-lg font-semibold text-highlighted">Вид плеера музыки</h2>
        <AdminFeatureBadges id="overlay-music-mode" />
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
      <div class="flex flex-wrap gap-2" role="group" aria-label="Вид плеера музыки">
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
        Действует на общую сцену <code>/overlay/scene</code> и отдельный оверлей <code>/overlay/music</code>.
        Оверлей в OBS подхватывает смену за несколько секунд без перезагрузки.
      </p>
    </div>
  </UCard>
</template>
