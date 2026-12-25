<script setup lang="ts">
// Тумблеры виджетов общей сцены: сохраняются сразу, оверлей в OBS подхватывает за несколько секунд.
import { WIDGET_GROUPS, widgetsOfGroup, type WidgetGroupId, type WidgetId, type WidgetStates } from '#shared/widgets';

const props = defineProps<{ states: WidgetStates | null }>();
const emit = defineEmits<{ changed: [] }>();

const { leaveIfSignedOut } = useAdminApi();
const toast = useToast();
const saving = ref<WidgetId | null>(null);

// Переключатель групп: «Все» или одна группа
const active = ref<WidgetGroupId | 'all'>('all');
const groups = computed(() =>
  WIDGET_GROUPS.filter((group) => active.value === 'all' || active.value === group.id).map((group) => {
    const widgets = widgetsOfGroup(group.id);
    return { ...group, widgets, on: widgets.filter((widget) => props.states?.[widget.id]).length };
  }),
);
const tabs = computed(() => [
  { value: 'all' as const, label: 'Все' },
  ...WIDGET_GROUPS.map((group) => ({ value: group.id, label: group.title })),
]);

const toggle = async (id: WidgetId, enabled: boolean) => {
  if (props.states === null) return;
  saving.value = id;
  try {
    await $fetch('/api/admin/widgets', { method: 'POST', body: { id, enabled } });
    emit('changed');
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) {
      toast.add({ title: adminErrorText(error), color: 'error', icon: 'i-lucide-triangle-alert' });
    }
  }
  saving.value = null;
};
</script>

<template>
  <UCard>
    <template #header>
      <h2 class="text-lg font-semibold text-highlighted">Виджеты сцены</h2>
    </template>

    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Группа виджетов">
        <UButton v-for="tab in tabs" :key="tab.value" v-bind="choiceProps(active === tab.value)" @click="active = tab.value">
          {{ tab.label }}
        </UButton>
      </div>

      <div class="flex flex-col gap-5">
        <section v-for="group in groups" :key="group.id" :aria-label="group.title">
          <div class="mb-1 flex items-baseline justify-between gap-2 rounded-md bg-elevated/50 px-3 py-1.5">
            <h3 class="text-xs font-semibold tracking-wide text-highlighted uppercase">{{ group.title }}</h3>
            <span v-if="states" class="text-xs text-muted tabular-nums">включено {{ group.on }} из {{ group.widgets.length }}</span>
          </div>
          <ul class="flex flex-col divide-y divide-default">
            <li v-for="widget in group.widgets" :key="widget.id" class="flex items-center justify-between gap-4 px-3 py-3">
              <div class="min-w-0">
                <p class="flex flex-wrap items-center gap-2 font-medium text-highlighted">
                  {{ widget.title }}
                  <AdminFeatureBadges :id="`widget:${widget.id}`" />
                </p>
                <p class="text-sm text-muted">{{ widget.description }}</p>
              </div>
              <USwitch
                :model-value="states?.[widget.id] ?? false"
                :disabled="states === null || saving === widget.id"
                :aria-label="widget.title"
                @update:model-value="toggle(widget.id, $event)"
              />
            </li>
          </ul>
        </section>
      </div>
      <p class="text-sm text-muted">
        Действует на общую сцену <code>/overlay/scene</code> («Задачи эфира» — также на <code>chatting</code> и <code>brb</code>, «Счётчик эфира» и «Реакции чата» — также на <code>chatting</code>).
      </p>
    </div>
  </UCard>
</template>
