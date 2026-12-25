<script setup lang="ts">
// Базовый слой «Живой мир» в админке: 4 времени года, 4 плавные фазы суток и интенсивность.
// Сохраняется сразу по клику, оверлей подхватывает за несколько секунд.
import type { SeasonIntensity } from '#shared/seasons';
import {
  DAY_PHASES,
  DAY_PHASE_META,
  DAY_SCHEDULES,
  WORLD_SEASONS,
  WORLD_SEASON_META,
  formatScheduleMinutes,
  resolveWorld,
  type DayPhaseMode,
  type WorldSeasonMode,
  type WorldSettings,
  type WorldUpdate,
} from '#shared/world';

const props = defineProps<{ settings: WorldSettings | null }>();
const emit = defineEmits<{ changed: [] }>();

const { leaveIfSignedOut } = useAdminApi();
const toast = useToast();
const saving = ref(false);

const SEASON_OPTIONS: { value: WorldSeasonMode; label: string }[] = [
  { value: 'off', label: 'Выключено' },
  { value: 'auto', label: 'Авто по календарю' },
  ...WORLD_SEASONS.map((id) => ({ value: id, label: WORLD_SEASON_META[id].label })),
];

const PHASE_OPTIONS: { value: DayPhaseMode; label: string }[] = [
  { value: 'auto', label: 'Авто по часам' },
  ...DAY_PHASES.map((id) => ({ value: id, label: DAY_PHASE_META[id].label })),
];

const INTENSITY_OPTIONS: { value: SeasonIntensity; label: string }[] = [
  { value: 'light', label: 'Лёгкая' },
  { value: 'full', label: 'Полная' },
];

const resolved = computed(() => (props.settings ? resolveWorld(props.settings, new Date()) : null));

const statusText = computed(() => {
  if (!resolved.value) return 'выключен';
  return `${WORLD_SEASON_META[resolved.value.season].label} · ${DAY_PHASE_META[resolved.value.phase].label}`;
});

const scheduleHint = computed(() => {
  const season = resolved.value?.season ?? 'winter';
  const s = DAY_SCHEDULES[season];
  return `${WORLD_SEASON_META[season].label}: утро ${formatScheduleMinutes(s.morning)} · день ${formatScheduleMinutes(s.day)} · закат ${formatScheduleMinutes(s.sunset)} · ночь ${formatScheduleMinutes(s.night)} (плавный переход ~24 мин).`;
});

const save = async (patch: WorldUpdate) => {
  if (!props.settings) return;
  saving.value = true;
  try {
    await $fetch('/api/admin/world', { method: 'POST', body: patch });
    emit('changed');
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) {
      toast.add({ title: adminErrorText(error), color: 'error', icon: 'i-lucide-triangle-alert' });
    }
  }
  saving.value = false;
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="flex items-center gap-2 text-base font-semibold text-highlighted">
          Живой мир
          <AdminFeatureBadges id="living-world" />
        </h2>
        <UBadge :color="resolved ? 'success' : 'neutral'" variant="subtle">
          {{ statusText }}
        </UBadge>
      </div>
    </template>

    <div class="flex flex-col gap-5">
      <p class="text-sm text-muted">
        Базовый слой оверлеев: земля под героями, дерево справа, сезонные частицы по краям, костёр и плавная смена времени суток. Праздники ниже ложатся поверх него.
      </p>

      <!-- Время года -->
      <div class="flex flex-col gap-2">
        <p class="text-sm font-medium text-highlighted">Время года</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="item in SEASON_OPTIONS"
            :key="item.value"
            size="sm"
            v-bind="choiceProps(settings?.season === item.value)"
            :disabled="settings === null || saving"
            @click="save({ season: item.value })"
          >
            {{ item.label }}
          </UButton>
        </div>
        <p v-if="resolved" class="text-xs text-muted">
          {{ WORLD_SEASON_META[resolved.season].label }} ({{ WORLD_SEASON_META[resolved.season].monthsLabel }}):
          {{ WORLD_SEASON_META[resolved.season].summary }}
        </p>
      </div>

      <!-- Время суток -->
      <div class="flex flex-col gap-2">
        <p class="text-sm font-medium text-highlighted">Время суток</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="item in PHASE_OPTIONS"
            :key="item.value"
            size="sm"
            v-bind="choiceProps(settings?.dayPhase === item.value)"
            :disabled="settings === null || saving"
            @click="save({ dayPhase: item.value })"
          >
            {{ item.label }}
          </UButton>
        </div>
        <p class="text-xs text-muted">
          {{ scheduleHint }}
        </p>
      </div>

      <!-- Интенсивность -->
      <div class="flex flex-col gap-2">
        <p class="text-sm font-medium text-highlighted">Насколько заметно</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="item in INTENSITY_OPTIONS"
            :key="item.value"
            size="sm"
            v-bind="choiceProps(settings?.intensity === item.value)"
            :disabled="settings === null || saving"
            @click="save({ intensity: item.value })"
          >
            {{ item.label }}
          </UButton>
        </div>
        <p class="text-xs text-muted">
          «Лёгкая»: мягкая земля, дерево, спокойные частицы и тихий костёр. «Полная»: следы/приминание под шагами героев, цветы и листья на земле, больше частиц и искры костра.
        </p>
      </div>

      <p class="text-xs text-muted">
        Действует на оверлеи (<code>/overlay/scene</code>, <code>chatting</code>, <code>brb</code> и др.); сайт для зрителей не меняет. Превью без OBS:
        <NuxtLink class="underline" to="/dev/seasons" target="_blank">/dev/seasons</NuxtLink>.
      </p>
    </div>
  </UCard>
</template>
