<script setup lang="ts">
// Настройки интерактивных реакций чата: звук (со 2-го уровня), громкость, эмоуты канала и триггеры 6 групп.
import {
  REACTION_GROUPS,
  REACTION_MAX_TRIGGER_LENGTH,
  REACTION_MAX_TRIGGERS_PER_GROUP,
  defaultReactionSettings,
  normalizeTrigger,
  type ReactionGroupId,
  type ReactionSettings,
} from '#shared/reactions';
import { playReactionSound } from '~/utils/reactionSound';

const props = defineProps<{ settings: ReactionSettings | null }>();
const emit = defineEmits<{ changed: [] }>();

const { leaveIfSignedOut } = useAdminApi();
const toast = useToast();

const cloneSettings = (src: ReactionSettings): ReactionSettings => ({
  soundEnabled: src.soundEnabled,
  soundVolume: src.soundVolume,
  channelEmotesEnabled: src.channelEmotesEnabled,
  groups: {
    laugh: { enabled: src.groups.laugh.enabled, triggers: [...src.groups.laugh.triggers] },
    hype: { enabled: src.groups.hype.enabled, triggers: [...src.groups.hype.triggers] },
    gg: { enabled: src.groups.gg.enabled, triggers: [...src.groups.gg.triggers] },
    fail: { enabled: src.groups.fail.enabled, triggers: [...src.groups.fail.triggers] },
    love: { enabled: src.groups.love.enabled, triggers: [...src.groups.love.triggers] },
    vibe: { enabled: src.groups.vibe.enabled, triggers: [...src.groups.vibe.triggers] },
  },
});

const draft = ref<ReactionSettings>(defaultReactionSettings());
const dirty = ref(false);
const saving = ref(false);
const inputs = reactive<Record<ReactionGroupId, string>>({
  laugh: '',
  hype: '',
  gg: '',
  fail: '',
  love: '',
  vibe: '',
});

const EDITOR_OPEN_KEY = 'admin-reactions-editor-open';
const editorOpen = ref(false);
onMounted(() => {
  try {
    editorOpen.value = localStorage.getItem(EDITOR_OPEN_KEY) === '1';
  } catch {
    // localStorage недоступен
  }
});
const toggleEditor = () => {
  editorOpen.value = !editorOpen.value;
  try {
    localStorage.setItem(EDITOR_OPEN_KEY, editorOpen.value ? '1' : '0');
  } catch {
    // игнорируем
  }
};

// Не перетираем несохранённые правки при фоновом обновлении страницы раз в 5 с
watch(
  () => props.settings,
  (next) => {
    if (next && !dirty.value) {
      draft.value = cloneSettings(next);
    }
  },
  { immediate: true },
);

const markDirty = () => {
  dirty.value = true;
};

const addTrigger = (groupId: ReactionGroupId) => {
  const cleaned = normalizeTrigger(inputs[groupId]);
  if (!cleaned) return;
  const list = draft.value.groups[groupId].triggers;
  if (list.length >= REACTION_MAX_TRIGGERS_PER_GROUP) {
    toast.add({
      title: `Максимум ${REACTION_MAX_TRIGGERS_PER_GROUP} триггеров в одной группе`,
      color: 'warning',
      icon: 'i-lucide-triangle-alert',
    });
    return;
  }
  const exists = list.some((item) => item.toLowerCase() === cleaned.toLowerCase());
  if (!exists) {
    list.push(cleaned);
    markDirty();
  }
  inputs[groupId] = '';
};

const removeTrigger = (groupId: ReactionGroupId, index: number) => {
  draft.value.groups[groupId].triggers.splice(index, 1);
  markDirty();
};

const resetDefaults = () => {
  draft.value = defaultReactionSettings();
  markDirty();
};

const testSound = () => {
  playReactionSound('hype', 2, draft.value.soundVolume);
};

const save = async () => {
  if (props.settings === null) return;
  saving.value = true;
  try {
    const res = await $fetch<{ ok: boolean; reactions: ReactionSettings }>('/api/admin/reactions', {
      method: 'POST',
      body: draft.value,
    });
    draft.value = cloneSettings(res.reactions);
    dirty.value = false;
    toast.add({ title: 'Настройки реакций сохранены', color: 'success', icon: 'i-lucide-check' });
    emit('changed');
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) {
      toast.add({ title: adminErrorText(error), color: 'error', icon: 'i-lucide-triangle-alert' });
    }
  }
  saving.value = false;
};

const enabledGroupsCount = computed(
  () => REACTION_GROUPS.filter((g) => draft.value.groups[g.id].enabled).length,
);
const totalTriggersCount = computed(
  () => REACTION_GROUPS.reduce((sum, g) => sum + draft.value.groups[g.id].triggers.length, 0),
);
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-lg font-semibold text-highlighted">Реакции чата</h2>
          <AdminFeatureBadges id="widget:reactions" />
        </div>
        <span v-if="dirty" class="text-xs font-medium text-warning">Есть несохранённые правки</span>
      </div>
    </template>

    <div v-if="settings === null" class="flex flex-col gap-3" aria-busy="true" aria-label="Загрузка">
      <USkeleton class="h-10 rounded-lg" />
      <USkeleton class="h-10 rounded-lg" />
      <USkeleton class="h-10 rounded-lg" />
    </div>

    <div v-else class="flex flex-col gap-5">
      <!-- Звук и эмоуты канала -->
      <div class="flex flex-col divide-y divide-default rounded-lg border border-default">
        <div class="flex items-center justify-between gap-4 px-3 py-3">
          <div class="min-w-0">
            <p class="font-medium text-highlighted">Звук при комбо (со 2-го уровня)</p>
            <p class="text-sm text-muted">
              Одиночные реакции всегда бесшумные; звук включается, когда эмоцию поддержали 2+ зрителя (кулдаун 7 с).
            </p>
          </div>
          <USwitch
            v-model="draft.soundEnabled"
            aria-label="Звук реакций чата"
            @update:model-value="markDirty"
          />
        </div>

        <div class="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <p class="font-medium text-highlighted">
              Громкость звука: <span class="tabular-nums">{{ draft.soundVolume }}%</span>
            </p>
            <p class="text-sm text-muted">Мягкий синтез через Web Audio API (работает в OBS без файлов).</p>
          </div>
          <div class="flex items-center gap-3 sm:w-64">
            <input
              v-model.number="draft.soundVolume"
              type="range"
              min="0"
              max="100"
              step="5"
              :disabled="!draft.soundEnabled"
              aria-label="Громкость звука реакций"
              class="w-full accent-primary disabled:opacity-40"
              @input="markDirty"
            />
            <UButton
              color="neutral"
              variant="subtle"
              icon="i-lucide-volume-2"
              :disabled="!draft.soundEnabled || draft.soundVolume === 0"
              @click="testSound"
            >
              Тест
            </UButton>
          </div>
        </div>

        <div class="flex items-center justify-between gap-4 px-3 py-3">
          <div class="min-w-0">
            <p class="font-medium text-highlighted">Эмоуты канала Twitch (7-я группа)</p>
            <p class="text-sm text-muted">
              Автоматически подхватывает все фолловерские, сабовские и анимированные эмоуты канала. Чужие эмоуты игнорируются.
            </p>
          </div>
          <USwitch
            v-model="draft.channelEmotesEnabled"
            aria-label="Эмоуты канала Twitch"
            @update:model-value="markDirty"
          />
        </div>
      </div>

      <!-- Сворачиваемый редактор слов и эмоутов (v-show сохраняет несохранённый ввод) -->
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <UButton
            color="neutral"
            variant="subtle"
            :icon="editorOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            @click="toggleEditor"
          >
            {{ editorOpen ? 'Свернуть слова и эмоуты' : 'Настроить слова и эмоуты' }}
          </UButton>
          <span class="text-xs text-muted tabular-nums">
            активно {{ enabledGroupsCount }} из {{ REACTION_GROUPS.length }} групп · {{ totalTriggersCount }} триггеров
          </span>
        </div>

        <div v-show="editorOpen" class="grid gap-4 lg:grid-cols-2">
          <section
            v-for="group in REACTION_GROUPS"
            :key="group.id"
            class="flex flex-col gap-3 rounded-lg border border-default p-3"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-medium text-highlighted">{{ group.title }}</p>
                <p class="text-xs text-muted">{{ group.description }}</p>
              </div>
              <USwitch
                v-model="draft.groups[group.id].enabled"
                :aria-label="`Включить группу ${group.title}`"
                @update:model-value="markDirty"
              />
            </div>

            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="(trigger, idx) in draft.groups[group.id].triggers"
                :key="`${group.id}-${trigger}-${idx}`"
                class="inline-flex items-center gap-1 rounded-md border border-default bg-elevated/60 px-2 py-1 text-xs text-highlighted"
              >
                <span>{{ trigger }}</span>
                <button
                  type="button"
                  class="inline-flex items-center text-muted transition-colors hover:text-error"
                  :aria-label="`Удалить ${trigger}`"
                  @click="removeTrigger(group.id, idx)"
                >
                  <UIcon name="i-lucide-x" class="size-3.5" />
                </button>
              </span>
              <span v-if="draft.groups[group.id].triggers.length === 0" class="text-xs text-muted">
                Список пуст — группа не будет срабатывать.
              </span>
            </div>

            <form class="flex gap-2" @submit.prevent="addTrigger(group.id)">
              <UInput
                v-model="inputs[group.id]"
                :maxlength="REACTION_MAX_TRIGGER_LENGTH"
                placeholder="Слово или эмоут (Enter)"
                class="min-w-0 flex-1"
              />
              <UButton type="submit" color="neutral" variant="subtle" icon="i-lucide-plus">
                Добавить
              </UButton>
            </form>
          </section>
        </div>
      </div>

      <!-- Кнопки действий: одна главная primary-кнопка карточки -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-default pt-4">
        <UButton
          color="error"
          variant="soft"
          icon="i-lucide-rotate-ccw"
          :disabled="saving"
          @click="resetDefaults"
        >
          Сбросить к стандартным
        </UButton>
        <UButton
          color="primary"
          icon="i-lucide-save"
          :loading="saving"
          :disabled="!dirty || saving"
          @click="save"
        >
          Сохранить
        </UButton>
      </div>
    </div>
  </UCard>
</template>
