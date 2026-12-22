<script setup lang="ts">
// Карточка фоновых плейлистов в /admin/music: импорт, выбор, обновление и редактирование треков.
import { formatTrackTime, type MusicAdminSnapshot } from '#shared/music';

const props = defineProps<{
  snapshot: MusicAdminSnapshot;
  busy: string | null;
}>();

const emit = defineEmits<{
  toggleShuffle: [];
  importPlaylist: [url: string, clear: () => void];
  selectPlaylist: [playlistId: number | null];
  syncPlaylist: [playlistId: number];
  deletePlaylist: [playlistId: number];
  addTrack: [playlistId: number, input: string, clear: () => void];
  removeTrack: [trackId: number];
  playTrack: [playlistId: number, trackId: number];
}>();

const playlistUrl = ref('');
const newTrackInput = ref('');
const showTracks = ref(false);

const activePlaylist = computed(() => {
  const id = props.snapshot.settings.activePlaylistId;
  return props.snapshot.playlists.find((p) => p.id === id) ?? null;
});

const onImport = () => {
  const value = playlistUrl.value.trim();
  if (!value) return;
  emit('importPlaylist', value, () => {
    playlistUrl.value = '';
  });
};

const onAddTrack = () => {
  if (!activePlaylist.value) return;
  const value = newTrackInput.value.trim();
  if (!value) return;
  emit('addTrack', activePlaylist.value.id, value, () => {
    newTrackInput.value = '';
  });
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-library" class="size-5 text-primary" />
          <span class="text-lg font-semibold text-highlighted">Фоновые плейлисты</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs text-muted">Shuffle</span>
          <USwitch :model-value="snapshot.settings.shuffle" @update:model-value="emit('toggleShuffle')" />
        </div>
      </div>
    </template>

    <div class="space-y-4">
      <form class="flex gap-2" @submit.prevent="onImport">
        <UInput
          v-model="playlistUrl"
          class="flex-1"
          placeholder="Ссылка на плейлист YouTube / YouTube Music…"
        />
        <UButton
          type="submit"
          color="primary"
          icon="i-lucide-download"
          :loading="busy === 'import'"
        >
          Импорт
        </UButton>
      </form>

      <div v-if="snapshot.playlists.length === 0" class="text-sm text-muted">
        Плейлистов пока нет. Вставьте ссылку на плейлист YouTube Music (с доступом «По ссылке» или «Открытый»).
      </div>

      <div v-else class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="pl in snapshot.playlists"
            :key="pl.id"
            v-bind="choiceProps(pl.id === snapshot.settings.activePlaylistId)"
            size="lg"
            @click="emit('selectPlaylist', pl.id)"
          >
            {{ pl.title }} ({{ pl.trackCount }})
          </UButton>
          <UButton
            v-bind="choiceProps(snapshot.settings.activePlaylistId === null)"
            size="lg"
            @click="emit('selectPlaylist', null)"
          >
            Выкл
          </UButton>
        </div>

        <div v-if="activePlaylist" class="space-y-2 rounded-lg border border-default p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-sm font-semibold">
              {{ activePlaylist.title }} · {{ activePlaylist.trackCount }} треков
            </div>
            <div class="flex flex-wrap gap-2">
              <UButton
                v-if="activePlaylist.youtubeId"
                color="neutral"
                variant="subtle"
                size="md"
                icon="i-lucide-refresh-cw"
                :loading="busy === `sync-${activePlaylist.id}`"
                @click="emit('syncPlaylist', activePlaylist.id)"
              >
                Обновить
              </UButton>
              <UButton
                color="neutral"
                variant="subtle"
                size="md"
                :icon="showTracks ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                @click="showTracks = !showTracks"
              >
                {{ showTracks ? 'Скрыть треки' : 'Показать треки' }}
              </UButton>
              <UButton
                color="error"
                variant="soft"
                size="md"
                icon="i-lucide-trash-2"
                aria-label="Удалить плейлист"
                :loading="busy === `del-pl-${activePlaylist.id}`"
                @click="emit('deletePlaylist', activePlaylist.id)"
              />
            </div>
          </div>

          <div v-show="showTracks" class="space-y-2 pt-2">
            <form class="flex gap-2" @submit.prevent="onAddTrack">
              <UInput
                v-model="newTrackInput"
                size="sm"
                class="flex-1"
                placeholder="Добавить отдельный трек (ссылка или название)…"
              />
              <UButton
                type="submit"
                color="neutral"
                variant="subtle"
                size="sm"
                icon="i-lucide-plus"
                :loading="busy === 'add-track'"
              >
                Добавить
              </UButton>
            </form>

            <div class="max-h-72 space-y-1 overflow-y-auto pr-1">
              <div
                v-for="track in activePlaylist.tracks"
                :key="track.id"
                class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-elevated/60"
              >
                <UButton
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  icon="i-lucide-play"
                  @click="emit('playTrack', activePlaylist.id, track.id)"
                />
                <div class="min-w-0 flex-1">
                  <div class="truncate text-sm">{{ track.title }}</div>
                  <div class="truncate text-xs text-muted">
                    {{ track.channelTitle }} · {{ formatTrackTime(track.durationSec) }}
                  </div>
                </div>
                <UButton
                  color="error"
                  variant="ghost"
                  size="xs"
                  icon="i-lucide-x"
                  @click="emit('removeTrack', track.id)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>
