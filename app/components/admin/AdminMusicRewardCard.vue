<script setup lang="ts">
// Карточка награды Twitch за баллы, автофильтров и чёрного списка в /admin/music.
import type { MusicAdminSnapshot } from '#shared/music';

defineProps<{
  snapshot: MusicAdminSnapshot;
  busy: string | null;
  rewardDraft: { title: string; cost: number };
  filterDraft: { maxDurationMin: number; minViews: number; maxPerUser: number; repeatCooldownMin: number };
}>();

const emit = defineEmits<{
  rewardOp: [op: 'create' | 'remove' | 'pause' | 'resume'];
  saveFilters: [];
  removeBlacklist: [id: number];
}>();

const showFilters = ref(false);
const showBlacklist = ref(false);
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-shield-check" class="size-5 text-primary" />
        <span class="text-lg font-semibold text-highlighted">Награда Twitch и фильтры</span>
      </div>
    </template>

    <div class="space-y-4">
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-sm font-semibold tracking-wide text-muted uppercase">Награда за баллы канала</span>
          <UBadge
            v-if="snapshot.settings.rewardId"
            :color="snapshot.settings.rewardPaused ? 'warning' : 'success'"
            variant="subtle"
            size="lg"
          >
            {{ snapshot.settings.rewardPaused ? 'На паузе' : 'Активна' }}
          </UBadge>
        </div>

        <div v-if="!snapshot.settings.rewardId" class="space-y-3">
          <div class="grid gap-3 sm:grid-cols-2">
            <UFormField label="Название награды">
              <UInput v-model="rewardDraft.title" placeholder="Song Request" class="w-full" />
            </UFormField>
            <UFormField label="Цена в баллах">
              <UInput v-model.number="rewardDraft.cost" type="number" min="1" placeholder="500" class="w-full" />
            </UFormField>
          </div>
          <UButton
            color="neutral"
            variant="subtle"
            icon="i-lucide-sparkles"
            :loading="busy === 'reward-create'"
            @click="emit('rewardOp', 'create')"
          >
            Создать награду в Twitch
          </UButton>
          <p class="text-xs text-muted">
            Бот сам создаст награду с полем ввода — только так Twitch разрешает автоматически возвращать баллы при отказе.
          </p>
        </div>

        <div v-else class="flex flex-wrap gap-2">
          <UButton
            v-if="!snapshot.settings.rewardPaused"
            color="neutral"
            variant="subtle"
            icon="i-lucide-pause"
            :loading="busy === 'reward-pause'"
            @click="emit('rewardOp', 'pause')"
          >
            Пауза приёма
          </UButton>
          <UButton
            v-else
            color="primary"
            icon="i-lucide-play"
            :loading="busy === 'reward-resume'"
            @click="emit('rewardOp', 'resume')"
          >
            Возобновить приём
          </UButton>
          <UButton
            color="error"
            variant="soft"
            icon="i-lucide-trash-2"
            :loading="busy === 'reward-remove'"
            @click="emit('rewardOp', 'remove')"
          >
            Удалить награду
          </UButton>
        </div>
      </div>

      <div class="border-t border-default pt-3">
        <button
          type="button"
          class="flex w-full items-center justify-between text-left text-sm font-semibold tracking-wide text-muted uppercase"
          @click="showFilters = !showFilters"
        >
          <span>Автофильтры (до {{ filterDraft.maxDurationMin }} мин, от {{ formatNumber(filterDraft.minViews) }} просм.)</span>
          <UIcon :name="showFilters ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="size-4" />
        </button>
        <div v-show="showFilters" class="mt-3 space-y-3">
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1">
              <label class="text-xs text-muted">Макс. длительность (мин)</label>
              <UInput v-model.number="filterDraft.maxDurationMin" type="number" min="1" max="15" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-muted">Мин. просмотров</label>
              <UInput v-model.number="filterDraft.minViews" type="number" min="0" step="500" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-muted">Заказов от одного зрителя</label>
              <UInput v-model.number="filterDraft.maxPerUser" type="number" min="1" max="10" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-muted">Анти-повтор (мин)</label>
              <UInput v-model.number="filterDraft.repeatCooldownMin" type="number" min="0" max="240" />
            </div>
          </div>
          <UButton color="neutral" variant="subtle" :loading="busy === 'filters'" @click="emit('saveFilters')">
            Сохранить фильтры
          </UButton>
        </div>
      </div>

      <div class="border-t border-default pt-3">
        <button
          type="button"
          class="flex w-full items-center justify-between text-left text-sm font-semibold tracking-wide text-muted uppercase"
          @click="showBlacklist = !showBlacklist"
        >
          <span>Чёрный список ({{ snapshot.blacklist.length }})</span>
          <UIcon :name="showBlacklist ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="size-4" />
        </button>
        <div v-show="showBlacklist" class="mt-2 space-y-1.5">
          <div v-if="snapshot.blacklist.length === 0" class="text-sm text-muted">
            Чёрный список пуст.
          </div>
          <div
            v-for="entry in snapshot.blacklist"
            :key="entry.id"
            class="flex items-center justify-between gap-2 rounded-md border border-default px-2.5 py-1.5"
          >
            <div class="min-w-0">
              <div class="truncate text-sm">{{ entry.label }}</div>
              <div class="text-xs text-muted">{{ entry.kind === 'channel' ? 'Канал' : 'Видео' }}</div>
            </div>
            <UButton
              color="error"
              variant="ghost"
              size="xs"
              icon="i-lucide-x"
              @click="emit('removeBlacklist', entry.id)"
            />
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>
