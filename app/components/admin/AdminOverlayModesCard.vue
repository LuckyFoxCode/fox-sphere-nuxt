<script setup lang="ts">
// Компактная карточка режимов оформления общей сцены `/overlay/scene`:
// шапка, плеер музыки и цель фолловеров (`full` | `minimal`) в одном блоке.
import type { FollowGoalMode, HeaderMode, MusicMode } from '#shared/widgets';

type ModeKey = 'header' | 'music' | 'followGoal';
type ModeValue = 'full' | 'minimal';

const props = defineProps<{
  headerMode: HeaderMode | null;
  musicMode: MusicMode | null;
  followGoalMode: FollowGoalMode | null;
}>();
const emit = defineEmits<{ changed: [] }>();

const { act } = useAdminApi();
const saving = ref<ModeKey | null>(null);

const OPTIONS: readonly { value: ModeValue; label: string }[] = [
  { value: 'full', label: 'Обычный' },
  { value: 'minimal', label: 'Минимальный' },
];

const rows = computed(() => [
  {
    key: 'header' as const,
    title: 'Шапка сцены',
    feature: 'overlay-header-mode',
    current: props.headerMode,
    endpoint: '/api/admin/header-mode',
    description:
      props.headerMode === 'minimal'
        ? 'Тонкая плашка справа сверху, растёт влево при появлении таймера, буста XP и отсчёта до босса.'
        : 'Ряд графитовых наклеек одной высоты: ячейки XP, чип !spin и цифры таймера.',
    done: (mode: ModeValue) =>
      `Шапка сцены переключится на ${mode === 'minimal' ? 'минимальный вид' : 'обычный вид'} за несколько секунд`,
  },
  {
    key: 'music' as const,
    title: 'Плеер музыки',
    feature: 'overlay-music-mode',
    current: props.musicMode,
    endpoint: '/api/admin/music-mode',
    description:
      props.musicMode === 'minimal'
        ? 'Тонкая плашка в одну строку: мини-обложка, трек, статус и полоса прогресса снизу.'
        : 'Карточка шириной с чат: обложка, статус заказа, бегущая строка и ячейки прогресса.',
    done: (mode: ModeValue) =>
      `Плеер переключится на ${mode === 'minimal' ? 'минимальный вид' : 'обычный вид'} за несколько секунд`,
  },
  {
    key: 'followGoal' as const,
    title: 'Цель фолловеров',
    feature: 'overlay-follow-goal-mode',
    current: props.followGoalMode,
    endpoint: '/api/admin/follow-goal-mode',
    description:
      props.followGoalMode === 'minimal'
        ? 'Тонкая плашка высотой с минимальную шапку: иконка, счётчик, процент и полоса снизу.'
        : 'Карточка под панелью XP: название цели из Twitch, счётчик, процент и полоса прогресса.',
    done: (mode: ModeValue) =>
      `Виджет Follow Goal переключится на ${mode === 'minimal' ? 'минимальный вид' : 'обычный вид'} за несколько секунд`,
  },
]);

const choose = async (row: (typeof rows.value)[number], mode: ModeValue) => {
  if (mode === row.current || saving.value !== null) return;
  saving.value = row.key;
  if (await act(row.endpoint, { mode }, row.done(mode))) {
    emit('changed');
  }
  saving.value = null;
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-semibold text-highlighted">Оформление оверлея</h2>
        <span class="text-xs text-muted">Действует на <code>/overlay/scene</code></span>
      </div>
    </template>

    <ul class="flex flex-col divide-y divide-default">
      <li
        v-for="row in rows"
        :key="row.key"
        class="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="min-w-0">
          <p class="flex flex-wrap items-center gap-2 font-medium text-highlighted">
            {{ row.title }}
            <AdminFeatureBadges :id="row.feature" />
          </p>
          <p class="text-sm text-muted">{{ row.description }}</p>
        </div>

        <div v-if="row.current === null" class="flex shrink-0 gap-2">
          <USkeleton class="h-10 w-24" />
          <USkeleton class="h-10 w-28" />
        </div>
        <div v-else class="flex shrink-0 flex-wrap gap-2" role="group" :aria-label="row.title">
          <UButton
            v-for="item in OPTIONS"
            :key="item.value"
            v-bind="choiceProps(row.current === item.value)"
            :disabled="saving !== null"
            :loading="saving === row.key && row.current !== item.value"
            @click="choose(row, item.value)"
          >
            {{ item.label }}
          </UButton>
        </div>
      </li>
    </ul>

    <p class="mt-4 border-t border-default pt-3 text-xs text-muted">
      OBS подхватывает смену вида за несколько секунд без перезагрузки. Для цели фолловеров нужно право
      <code>channel:read:goals</code>.
    </p>
  </UCard>
</template>
