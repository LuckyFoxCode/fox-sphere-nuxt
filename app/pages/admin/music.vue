<script setup lang="ts">
import {
  computeTrackProgress,
  formatTrackTime,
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

// Поля форм
const quickInput = ref('');
const playlistUrl = ref('');
const newTrackInput = ref('');
const showTracks = ref(false);
const showFilters = ref(false);
const showBlacklist = ref(false);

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
const progress = computed(() => {
  if (!current.value) return { elapsedSec: 0, durationSec: 0, ratio: 0 };
  return computeTrackProgress(current.value, nowMs.value);
});

const activePlaylist = computed(() => {
  const id = snapshot.value?.settings.activePlaylistId;
  return snapshot.value?.playlists.find((p) => p.id === id) ?? null;
});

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

const submitQuick = async () => {
  if (!quickInput.value.trim()) return;
  const res = await runAction(
    'submit',
    { action: 'submit', input: quickInput.value.trim(), bypassModeration: true },
    'Трек добавлен в очередь',
  );
  if (res) quickInput.value = '';
};

const approve = (id: number) => runAction(`approve-${id}`, { action: 'approve', id }, 'Заказ одобрен');
const reject = (id: number, blacklist?: 'video' | 'channel') =>
  runAction(
    `reject-${id}`,
    { action: 'reject', id, ...(blacklist ? { blacklist } : {}) },
    blacklist === 'channel' ? 'Отклонено, канал в ЧС, баллы возвращены' : 'Отклонено, баллы возвращены',
  );

const clearQueue = () => runAction('clear', { action: 'clearQueue', refund: true }, 'Очередь очищена, баллы возвращены');

const importPlaylist = async () => {
  if (!playlistUrl.value.trim()) return;
  const res = await runMusicPost<{ importedCount?: number; skippedCount?: number }>('import', {
    action: 'importPlaylist',
    input: playlistUrl.value.trim(),
  });
  if (res) {
    playlistUrl.value = '';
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
    useToast().add({
      title: `Обновлено: ${Number(res.importedCount ?? 0)} треков`,
      color: 'success',
    });
  }
};

const deletePlaylist = (playlistId: number) =>
  runAction(`del-pl-${playlistId}`, { action: 'deletePlaylist', playlistId }, 'Плейлист удалён');

const selectPlaylist = (playlistId: number | null) =>
  runAction('select-pl', { action: 'settings', patch: { activePlaylistId: playlistId } });

const toggleShuffle = () =>
  runAction('shuffle', { action: 'settings', patch: { shuffle: !(snapshot.value?.settings.shuffle ?? true) } });

const addTrack = async () => {
  if (!activePlaylist.value || !newTrackInput.value.trim()) return;
  const res = await runAction(
    'add-track',
    { action: 'addTrack', playlistId: activePlaylist.value.id, input: newTrackInput.value.trim() },
    'Трек добавлен в плейлист',
  );
  if (res) newTrackInput.value = '';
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
  if (snapshot.value) {
    snapshot.value.state = state;
  }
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

      <!-- Ряд 1: Плеер и Премодерация/Очередь -->
      <div class="grid gap-4 lg:grid-cols-2 *:h-full">
        <!-- Карточка плеера -->
        <UCard>
          <template #header>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-disc-3" class="size-5 text-primary" />
                <span class="text-lg font-semibold text-highlighted">Плеер</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-xs text-muted">Звук на этом устройстве</span>
                <USwitch v-model="playHere" />
              </div>
            </div>
          </template>

          <div class="space-y-4">
            <!-- Текущий трек -->
            <div v-if="current" class="flex items-center gap-3.5">
              <img
                :src="current.thumbnail"
                :alt="current.title"
                class="size-16 shrink-0 rounded-lg border border-default object-cover"
              />
              <div class="min-w-0 flex-1 space-y-1">
                <div class="truncate text-base font-semibold text-highlighted">{{ current.title }}</div>
                <div class="truncate text-sm text-muted">{{ current.channelTitle }}</div>
                <div class="pt-0.5">
                  <UBadge
                    v-if="current.source === 'request'"
                    color="info"
                    variant="soft"
                    size="md"
                    icon="i-lucide-user"
                  >
                    {{ current.requestedBy ? `Заказ от @${current.requestedBy}` : 'Заказ зрителя' }}
                  </UBadge>
                  <div v-else class="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                    <UIcon name="i-lucide-list-music" class="size-3.5 shrink-0" />
                    <span class="truncate">{{ current.playlistTitle ? `Плейлист: ${current.playlistTitle}` : 'Плейлист' }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="rounded-lg border border-dashed border-default p-4 text-sm text-muted">
              Ничего не играет. Импортируйте плейлист или добавьте трек ниже и нажмите «Играть».
            </div>

            <!-- Прогресс и время -->
            <div v-if="current" class="space-y-1.5">
              <div class="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  class="h-full rounded-full bg-primary transition-[width] duration-300"
                  :class="progress.ratio > 0 ? 'min-w-1.5' : ''"
                  :style="{ width: `${Math.min(100, progress.ratio * 100)}%` }"
                />
              </div>
              <div class="flex items-center justify-between text-xs text-muted tabular-nums">
                <span>{{ formatTrackTime(progress.elapsedSec) }}</span>
                <span>{{ progress.durationSec > 0 ? formatTrackTime(progress.durationSec) : 'Эфир' }}</span>
              </div>
            </div>

            <!-- Кнопки управления (одна акцентная кнопка) -->
            <div class="flex flex-wrap items-center gap-2">
              <UButton
                color="primary"
                :icon="current?.isPlaying ? 'i-lucide-pause' : 'i-lucide-play'"
                :loading="busy === 'play'"
                @click="togglePlay"
              >
                {{ current?.isPlaying ? 'Пауза' : 'Играть' }}
              </UButton>
              <UButton
                color="neutral"
                variant="subtle"
                icon="i-lucide-skip-forward"
                :loading="busy === 'skip'"
                @click="skip"
              >
                Скип
              </UButton>
              <UButton
                :color="snapshot.settings.muted ? 'error' : 'neutral'"
                variant="soft"
                :icon="snapshot.settings.muted ? 'i-lucide-volume-x' : 'i-lucide-volume-2'"
                @click="toggleMute"
              >
                {{ snapshot.settings.muted ? 'Звук выкл' : 'Mute' }}
              </UButton>
            </div>

            <!-- Два ползунка громкости -->
            <div class="grid gap-3 sm:grid-cols-2">
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs text-muted">
                  <span>Громкость фона</span>
                  <span class="tabular-nums">{{ bgVolumeDraft }}%</span>
                </div>
                <input
                  v-model.number="bgVolumeDraft"
                  type="range"
                  min="0"
                  max="100"
                  class="w-full accent-primary"
                  @input="scheduleVolumeSave"
                />
              </div>
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs text-muted">
                  <span>Громкость заказов</span>
                  <span class="tabular-nums">{{ reqVolumeDraft }}%</span>
                </div>
                <input
                  v-model.number="reqVolumeDraft"
                  type="range"
                  min="0"
                  max="100"
                  class="w-full accent-primary"
                  @input="scheduleVolumeSave"
                />
              </div>
            </div>

            <!-- Встроенный YouTube плеер (активен только когда включён тумблер) -->
            <AdminYouTubePlayer
              :enabled="playHere"
              :current="current"
              :volume="snapshot.state.volume"
              :muted="snapshot.settings.muted"
              @ended="onTrackEnded"
            />

            <!-- Быстрое добавление от стримера -->
            <form class="flex gap-2 pt-1" @submit.prevent="submitQuick">
              <UInput
                v-model="quickInput"
                class="flex-1"
                placeholder="Ссылка YouTube / YouTube Music или название трека…"
              />
              <UButton
                type="submit"
                color="neutral"
                variant="subtle"
                icon="i-lucide-plus"
                :loading="busy === 'submit'"
              >
                В очередь
              </UButton>
            </form>
          </div>
        </UCard>

        <!-- Карточка премодерации и очереди -->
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
            <!-- На проверке -->
            <div class="space-y-2">
              <div class="text-sm font-semibold tracking-wide text-muted uppercase">На проверке</div>
              <div v-if="snapshot.pending.length === 0" class="text-sm text-muted">
                Нет заказов, ожидающих проверки.
              </div>
              <div v-else class="space-y-2">
                <div
                  v-for="item in snapshot.pending"
                  :key="item.id"
                  class="rounded-lg border border-default bg-elevated/40 p-3 space-y-2"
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
                      @click="approve(item.id)"
                    >
                      Одобрить
                    </UButton>
                    <UButton
                      color="error"
                      variant="soft"
                      size="sm"
                      icon="i-lucide-x"
                      :loading="busy === `reject-${item.id}`"
                      @click="reject(item.id)"
                    >
                      Отклонить
                    </UButton>
                    <UButton
                      color="neutral"
                      variant="subtle"
                      size="sm"
                      icon="i-lucide-ban"
                      :loading="busy === `reject-${item.id}`"
                      @click="reject(item.id, 'channel')"
                    >
                      В ЧС канала
                    </UButton>
                  </div>
                </div>
              </div>
            </div>

            <!-- Одобренная очередь -->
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
                  @click="clearQueue"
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
                    @click="reject(item.id)"
                  />
                </div>
              </div>
            </div>
          </div>
        </UCard>
      </div>

      <!-- Ряд 2: Фоновые плейлисты и Награда/Фильтры -->
      <div class="grid gap-4 lg:grid-cols-2 *:h-full">
        <!-- Фоновые плейлисты -->
        <UCard>
          <template #header>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-library" class="size-5 text-primary" />
                <span class="text-lg font-semibold text-highlighted">Фоновые плейлисты</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-xs text-muted">Shuffle</span>
                <USwitch :model-value="snapshot.settings.shuffle" @update:model-value="toggleShuffle" />
              </div>
            </div>
          </template>

          <div class="space-y-4">
            <form class="flex gap-2" @submit.prevent="importPlaylist">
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
                  @click="selectPlaylist(pl.id)"
                >
                  {{ pl.title }} ({{ pl.trackCount }})
                </UButton>
                <UButton
                  v-bind="choiceProps(snapshot.settings.activePlaylistId === null)"
                  size="lg"
                  @click="selectPlaylist(null)"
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
                      @click="syncPlaylist(activePlaylist.id)"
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
                      @click="deletePlaylist(activePlaylist.id)"
                    />
                  </div>
                </div>

                <div v-show="showTracks" class="space-y-2 pt-2">
                  <form class="flex gap-2" @submit.prevent="addTrack">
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
                        @click="playTrack(activePlaylist.id, track.id)"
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
                        @click="removeTrack(track.id)"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </UCard>

        <!-- Награда Twitch, фильтры и ЧС -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-shield-check" class="size-5 text-primary" />
              <span class="text-lg font-semibold text-highlighted">Награда Twitch и фильтры</span>
            </div>
          </template>

          <div class="space-y-4">
            <!-- Награда за баллы -->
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
                  @click="rewardOp('create')"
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
                  @click="rewardOp('pause')"
                >
                  Пауза приёма
                </UButton>
                <UButton
                  v-else
                  color="primary"
                  icon="i-lucide-play"
                  :loading="busy === 'reward-resume'"
                  @click="rewardOp('resume')"
                >
                  Возобновить приём
                </UButton>
                <UButton
                  color="error"
                  variant="soft"
                  icon="i-lucide-trash-2"
                  :loading="busy === 'reward-remove'"
                  @click="rewardOp('remove')"
                >
                  Удалить награду
                </UButton>
              </div>
            </div>

            <!-- Сворачиваемые фильтры -->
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
                <UButton color="neutral" variant="subtle" :loading="busy === 'filters'" @click="saveFilters">
                  Сохранить фильтры
                </UButton>
              </div>
            </div>

            <!-- Сворачиваемый ЧС -->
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
                    @click="removeBlacklist(entry.id)"
                  />
                </div>
              </div>
            </div>
          </div>
        </UCard>
      </div>
    </div>
  </AdminPage>
</template>
