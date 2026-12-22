<script setup lang="ts">
// Карточка премодерации и очереди заказов в /admin/music.
import { formatTrackTime, type MusicAdminSnapshot } from '#shared/music';

defineProps<{
  snapshot: MusicAdminSnapshot;
  busy: string | null;
}>();

const emit = defineEmits<{
  approve: [id: number];
  reject: [id: number, blacklist?: 'video' | 'channel'];
  clearQueue: [];
}>();
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-list-music" class="size-5 text-primary" />
          <span class="text-lg font-semibold text-highlighted">Премодерация и очередь</span>
        </div>
        <div class="flex items-center gap-2">
          <UBadge v-if="snapshot.pending.length > 0" color="warning" variant="subtle" size="lg">
            На проверке: {{ snapshot.pending.length }}
          </UBadge>
          <UBadge color="neutral" variant="subtle" size="lg">
            В очереди: {{ snapshot.queue.length }}
          </UBadge>
        </div>
      </div>
    </template>

    <div class="space-y-4">
      <div class="space-y-2">
        <div class="text-sm font-semibold tracking-wide text-muted uppercase">На проверке</div>
        <div v-if="snapshot.pending.length === 0" class="text-sm text-muted">
          Нет заказов, ожидающих проверки.
        </div>
        <div v-else class="space-y-2">
          <div
            v-for="item in snapshot.pending"
            :key="item.id"
            class="space-y-2 rounded-lg border border-default bg-elevated/40 p-3"
          >
            <div class="flex items-start gap-3">
              <img
                :src="item.thumbnail"
                :alt="item.title"
                class="size-14 shrink-0 rounded-md object-cover"
              />
              <div class="min-w-0 flex-1">
                <a
                  :href="`https://www.youtube.com/watch?v=${item.videoId}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="block truncate text-sm font-semibold hover:underline"
                >
                  {{ item.title }}
                </a>
                <div class="truncate text-xs text-muted">
                  {{ item.channelTitle }} · {{ formatTrackTime(item.durationSec) }}
                </div>
                <div class="text-xs text-muted">Заказал: @{{ item.requestedBy }}</div>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <UButton
                color="primary"
                size="sm"
                icon="i-lucide-check"
                :loading="busy === `approve-${item.id}`"
                @click="emit('approve', item.id)"
              >
                Одобрить
              </UButton>
              <UButton
                color="error"
                variant="soft"
                size="sm"
                icon="i-lucide-x"
                :loading="busy === `reject-${item.id}`"
                @click="emit('reject', item.id)"
              >
                Отклонить
              </UButton>
              <UButton
                color="neutral"
                variant="subtle"
                size="sm"
                icon="i-lucide-ban"
                :loading="busy === `reject-${item.id}`"
                @click="emit('reject', item.id, 'channel')"
              >
                В ЧС канала
              </UButton>
            </div>
          </div>
        </div>
      </div>

      <div class="space-y-2 border-t border-default pt-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-semibold tracking-wide text-muted uppercase">Очередь заказов</span>
          <UButton
            v-if="snapshot.queue.length > 0 || snapshot.pending.length > 0"
            color="error"
            variant="soft"
            size="xs"
            icon="i-lucide-trash-2"
            :loading="busy === 'clear'"
            @click="emit('clearQueue')"
          >
            Очистить с возвратом
          </UButton>
        </div>
        <div v-if="snapshot.queue.length === 0" class="text-sm text-muted">
          Очередь пуста — играет фоновый плейлист.
        </div>
        <div v-else class="space-y-1.5">
          <div
            v-for="(item, idx) in snapshot.queue"
            :key="item.id"
            class="flex items-center gap-2 rounded-lg border border-default px-2.5 py-2"
          >
            <span class="w-5 text-xs text-muted tabular-nums">{{ idx + 1 }}.</span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm">{{ item.title }}</div>
              <div class="truncate text-xs text-muted">
                @{{ item.requestedBy }} · {{ formatTrackTime(item.durationSec) }}
              </div>
            </div>
            <UButton
              color="error"
              variant="soft"
              size="xs"
              icon="i-lucide-x"
              :loading="busy === `reject-${item.id}`"
              @click="emit('reject', item.id)"
            />
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>
