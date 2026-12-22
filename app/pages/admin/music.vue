<script setup lang="ts">
import {
  MUSIC_LIMITS,
  type MusicAdminSnapshot,
  type MusicOverlayState,
} from '#shared/music';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const { $socket } = useNuxtApp();
const { act } = useAdminApi();

const snapshot = ref<MusicAdminSnapshot | null>(null);
const loading = ref(true);
const loadError = ref<string | null>(null);
const busy = ref<string | null>(null);

// Воспроизведение звука на этом устройстве: на ПК включено, на телефоне (< 768px) по умолчанию выключено
const AUDIO_KEY = 'fox-admin-music-audio-here';
const playHere = ref(false);
const initPlayHere = () => {
  const saved = localStorage.getItem(AUDIO_KEY);
  if (saved === '1' || saved === '0') {
    playHere.value = saved === '1';
  } else {
    playHere.value = window.innerWidth >= 768;
  }
};
watch(playHere, (on) => {
  if (import.meta.client) localStorage.setItem(AUDIO_KEY, on ? '1' : '0');
});

// Живой тик для прогресс-бара текущего трека
const nowMs = ref(Date.now());
let tickTimer: ReturnType<typeof setInterval> | null = null;

// Черновики настроек фильтров и награды
const filterDraft = reactive({
  maxDurationMin: 6,
  minViews: 1000,
  maxPerUser: 2,
  repeatCooldownMin: 30,
});
const rewardDraft = reactive({
  title: 'Song Request',
  cost: 500,
});

const bgVolumeDraft = ref(25);
const reqVolumeDraft = ref(50);

const syncDrafts = (data: MusicAdminSnapshot) => {
  filterDraft.maxDurationMin = Math.round(data.settings.maxDurationSec / 60);
  filterDraft.minViews = data.settings.minViews;
  filterDraft.maxPerUser = data.settings.maxPerUser;
  filterDraft.repeatCooldownMin = data.settings.repeatCooldownMin;
  rewardDraft.title = data.settings.rewardTitle;
  rewardDraft.cost = data.settings.rewardCost;
  bgVolumeDraft.value = data.settings.bgVolume;
  reqVolumeDraft.value = data.settings.reqVolume;
};

const fetchSnapshot = async (quiet = false) => {
  if (!quiet) loadError.value = null;
  try {
    const data = await $fetch<MusicAdminSnapshot>('/api/admin/music');
    snapshot.value = data;
    syncDrafts(data);
  } catch (error) {
    if (!quiet) {
      loadError.value =
        (error as { data?: { data?: { error?: string }; error?: string } })?.data?.data?.error ??
        (error as { data?: { error?: string } })?.data?.error ??
        'Не удалось загрузить состояние плеера';
    }
  } finally {
    loading.value = false;
  }
};

const runAction = async (key: string, body: Record<string, unknown>, toast?: string) => {
  busy.value = key;
  try {
    if (toast) {
      const ok = await act('/api/admin/music/action', body, toast);
      if (ok) await fetchSnapshot(true);
      return ok;
    }
    const res = await runMusicPost(key, body);
    return res !== null;
  } finally {
    busy.value = null;
  }
};

const runMusicPost = async <T extends Record<string, unknown>>(key: string, body: Record<string, unknown>): Promise<T | null> => {
  busy.value = key;
  try {
    const res = await $fetch<T>('/api/admin/music/action', { method: 'POST', body });
    await fetchSnapshot(true);
    return res;
  } catch (error) {
    const message =
      (error as { data?: { data?: { error?: string }; error?: string } })?.data?.data?.error ??
      (error as { data?: { error?: string } })?.data?.error ??
      'Не удалось выполнить действие';
    useToast().add({ title: message, color: 'error' });
    return null;
  } finally {
    busy.value = null;
  }
};

const current = computed(() => snapshot.value?.state.current ?? null);

// Громкость с небольшой задержкой при перетаскивании ползунка
let volumeTimer: ReturnType<typeof setTimeout> | null = null;
const scheduleVolumeSave = () => {
  if (volumeTimer) clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => {
    void runAction('volume', {
      action: 'settings',
      patch: { bgVolume: bgVolumeDraft.value, reqVolume: reqVolumeDraft.value },
    });
  }, 200);
};

const togglePlay = () => runAction('play', { action: current.value?.isPlaying ? 'pause' : 'play' });
const skip = () => runAction('skip', { action: 'skip' });
const toggleMute = () =>
  runAction('mute', { action: 'settings', patch: { muted: !(snapshot.value?.settings.muted ?? false) } });
const onTrackEnded = (playId: string) => {
  void runAction('ended', { action: 'ended', playId });
};

const submitQuick = async (input: string, clear: () => void) => {
  const res = await runAction('submit', { action: 'submit', input, bypassModeration: true }, 'Трек добавлен в очередь');
  if (res) clear();
};

const approve = (id: number) => runAction(`approve-${id}`, { action: 'approve', id }, 'Заказ одобрен');
const reject = (id: number, blacklist?: 'video' | 'channel') =>
  runAction(
    `reject-${id}`,
    { action: 'reject', id, ...(blacklist ? { blacklist } : {}) },
    blacklist === 'channel' ? 'Отклонено, канал в ЧС, баллы возвращены' : 'Отклонено, баллы возвращены',
  );
const clearQueue = () => runAction('clear', { action: 'clearQueue', refund: true }, 'Очередь очищена, баллы возвращены');

const importPlaylist = async (input: string, clear: () => void) => {
  const res = await runMusicPost<{ importedCount?: number; skippedCount?: number }>('import', {
    action: 'importPlaylist',
    input,
  });
  if (res) {
    clear();
    const imported = Number(res.importedCount ?? 0);
    const skipped = Number(res.skippedCount ?? 0);
    useToast().add({
      title: `Плейлист загружен: ${imported} треков${skipped > 0 ? ` (пропущено недоступных: ${skipped})` : ''}`,
      color: 'success',
    });
  }
};

const syncPlaylist = async (playlistId: number) => {
  const res = await runMusicPost<{ importedCount?: number }>(`sync-${playlistId}`, {
    action: 'syncPlaylist',
    playlistId,
  });
  if (res) {
    useToast().add({ title: `Обновлено: ${Number(res.importedCount ?? 0)} треков`, color: 'success' });
  }
};

const deletePlaylist = (playlistId: number) =>
  runAction(`del-pl-${playlistId}`, { action: 'deletePlaylist', playlistId }, 'Плейлист удалён');
const selectPlaylist = (playlistId: number | null) =>
  runAction('select-pl', { action: 'settings', patch: { activePlaylistId: playlistId } });
const toggleShuffle = () =>
  runAction('shuffle', { action: 'settings', patch: { shuffle: !(snapshot.value?.settings.shuffle ?? true) } });

const addTrack = async (playlistId: number, input: string, clear: () => void) => {
  const res = await runAction('add-track', { action: 'addTrack', playlistId, input }, 'Трек добавлен в плейлист');
  if (res) clear();
};
const removeTrack = (trackId: number) => runAction(`rm-track-${trackId}`, { action: 'removeTrack', trackId });
const playTrack = (playlistId: number, trackId: number) =>
  runAction(`play-track-${trackId}`, { action: 'playTrack', playlistId, trackId });

const saveFilters = () =>
  runAction(
    'filters',
    {
      action: 'settings',
      patch: {
        maxDurationSec: Math.max(
          MUSIC_LIMITS.minDurationSec,
          Math.min(MUSIC_LIMITS.maxDurationSec, Math.round(filterDraft.maxDurationMin * 60)),
        ),
        minViews: filterDraft.minViews,
        maxPerUser: filterDraft.maxPerUser,
        repeatCooldownMin: filterDraft.repeatCooldownMin,
      },
    },
    'Фильтры сохранены',
  );

const rewardOp = (op: 'create' | 'remove' | 'pause' | 'resume') =>
  runAction(
    `reward-${op}`,
    {
      action: 'reward',
      op,
      ...(op === 'create' ? { title: rewardDraft.title, cost: rewardDraft.cost } : {}),
    },
    op === 'create'
      ? 'Награда создана в Twitch'
      : op === 'remove'
        ? 'Награда удалена'
        : op === 'pause'
          ? 'Приём заказов поставлен на паузу'
          : 'Приём заказов возобновлён',
  );

const removeBlacklist = (id: number) => runAction(`bl-${id}`, { action: 'removeBlacklist', id }, 'Удалено из ЧС');

const onSocketState = (state: MusicOverlayState) => {
  if (snapshot.value) snapshot.value.state = state;
  void fetchSnapshot(true);
};

onMounted(() => {
  initPlayHere();
  void fetchSnapshot();
  $socket.connect();
  $socket.on('music:state', onSocketState);
  tickTimer = setInterval(() => {
    nowMs.value = Date.now();
  }, 500);
});

onBeforeUnmount(() => {
  $socket.off('music:state', onSocketState);
  if (tickTimer) clearInterval(tickTimer);
  if (volumeTimer) clearTimeout(volumeTimer);
});
</script>

<template>
  <AdminPage
    title="Музыка"
    description="Заказы треков за баллы, премодерация и фоновые плейлисты. Звук играет в этой вкладке браузера без рекламы."
    feature="music"
  >
    <div v-if="loading" class="grid gap-4 lg:grid-cols-2 *:h-full">
      <USkeleton class="h-64 rounded-xl" />
      <USkeleton class="h-64 rounded-xl" />
      <USkeleton class="h-56 rounded-xl" />
      <USkeleton class="h-56 rounded-xl" />
    </div>

    <UAlert
      v-else-if="loadError"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="loadError"
    >
      <template #actions>
        <UButton color="neutral" variant="subtle" size="sm" @click="fetchSnapshot()">Повторить</UButton>
      </template>
    </UAlert>

    <div v-else-if="snapshot" class="space-y-4">
      <UAlert
        v-if="!snapshot.youtubeConfigured"
        color="warning"
        variant="subtle"
        icon="i-lucide-key-round"
        title="Не задан YOUTUBE_API_KEY"
        description="Добавьте ключ YouTube Data API v3 в .env.development / .env.production и перезапустите бота — без него импорт плейлистов и заказы треков не работают."
      />

      <div class="grid gap-4 lg:grid-cols-2 *:h-full">
        <AdminMusicPlayerCard
          v-model:play-here="playHere"
          v-model:bg-volume="bgVolumeDraft"
          v-model:req-volume="reqVolumeDraft"
          :snapshot="snapshot"
          :now-ms="nowMs"
          :busy="busy"
          @volume-input="scheduleVolumeSave"
          @toggle-play="togglePlay"
          @skip="skip"
          @toggle-mute="toggleMute"
          @ended="onTrackEnded"
          @submit-quick="submitQuick"
        />
        <AdminMusicQueueCard
          :snapshot="snapshot"
          :busy="busy"
          @approve="approve"
          @reject="reject"
          @clear-queue="clearQueue"
        />
      </div>

      <div class="grid gap-4 lg:grid-cols-2 *:h-full">
        <AdminMusicPlaylistsCard
          :snapshot="snapshot"
          :busy="busy"
          @toggle-shuffle="toggleShuffle"
          @import-playlist="importPlaylist"
          @select-playlist="selectPlaylist"
          @sync-playlist="syncPlaylist"
          @delete-playlist="deletePlaylist"
          @add-track="addTrack"
          @remove-track="removeTrack"
          @play-track="playTrack"
        />
        <AdminMusicRewardCard
          :snapshot="snapshot"
          :busy="busy"
          :reward-draft="rewardDraft"
          :filter-draft="filterDraft"
          @reward-op="rewardOp"
          @save-filters="saveFilters"
          @remove-blacklist="removeBlacklist"
        />
      </div>
    </div>
  </AdminPage>
</template>
