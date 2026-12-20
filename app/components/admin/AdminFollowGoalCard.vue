<script setup lang="ts">
// Выбор вида виджета цели фолловеров (`full` | `minimal`). Сама цель и прогресс тянутся из Twitch Creator Goals.
import type { FollowGoalMode } from '#shared/widgets';

const props = defineProps<{ current: FollowGoalMode | null }>();
const emit = defineEmits<{ changed: [] }>();

const MODES: readonly { value: FollowGoalMode; label: string; description: string }[] = [
  {
    value: 'full',
    label: 'Обычный',
    description: 'Карточка Fox Glass под панелью XP: название цели из Twitch, счётчик, процент и полоса прогресса.',
  },
  {
    value: 'minimal',
    label: 'Минимальный',
    description: 'Тонкая плашка высотой с минимальную шапку: иконка, счётчик, процент и полоса прогресса по нижнему краю.',
  },
];

const { act } = useAdminApi();
const saving = ref<FollowGoalMode | null>(null);

const choose = async (mode: FollowGoalMode) => {
  if (mode === props.current || saving.value !== null) return;
  saving.value = mode;
  const label = mode === 'minimal' ? 'минимальный вид' : 'обычный вид';
  if (await act('/api/admin/follow-goal-mode', { mode }, `Виджет Follow Goal переключится на ${label} за несколько секунд`)) {
    emit('changed');
  }
  saving.value = null;
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="text-lg font-semibold text-highlighted">Вид цели фолловеров</h2>
        <AdminFeatureBadges id="overlay-follow-goal-mode" />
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
      <div class="flex flex-wrap gap-2" role="group" aria-label="Вид цели фолловеров">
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
        Цель и текущий прогресс берутся напрямую из Twitch Creator Goals (нужно право
        <code>channel:read:goals</code>). Если виджет пустой, войдите заново под стримером через
        <code>/auth/twitch/broadcaster/login</code>.
      </p>
    </div>
  </UCard>
</template>
