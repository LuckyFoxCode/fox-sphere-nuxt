<script setup lang="ts">
// Превью музыкального виджета во всех состояниях поверх макета сцены 1920×1080.
// Не требует запущенного бота или сокета: состояние подставляется напрямую в useMusicStore.
import type { HeaderMode, MusicMode } from '#shared/widgets';

useHead({ title: 'Музыка: превью' });

const music = useMusicStore();

// Локальная SVG-обложка (работает без сети и без запросов к YouTube CDN)
const makeCover = (a: string, b: string, accent: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${a}"/>
          <stop offset="100%" stop-color="${b}"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#g)"/>
      <circle cx="88" cy="30" r="26" fill="${accent}" opacity="0.28"/>
      <circle cx="34" cy="92" r="32" fill="${accent}" opacity="0.18"/>
      <path d="M52 74V36l28-6v36" stroke="#f2ecf6" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="46" cy="75" r="8" fill="#f2ecf6"/>
      <circle cx="74" cy="69" r="8" fill="#f2ecf6"/>
    </svg>`,
  )}`;

const COVER_PLAYLIST = makeCover('#3a2c48', '#1d1826', '#e08aa4');
const COVER_REQUEST = makeCover('#43305e', '#241a33', '#bf94ff');
const COVER_LIVE = makeCover('#20403b', '#172326', '#8fc9b8');

const mode = ref<MusicMode>('full');
const headerMode = ref<HeaderMode>('full');
const bgTone = ref<'dark' | 'light'>('dark');

type PresetId = 'playlist' | 'request' | 'long' | 'paused' | 'muted' | 'live' | 'broken' | 'queue';

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'playlist', label: 'Плейлист' },
  { id: 'request', label: 'Заказ @nick' },
  { id: 'long', label: 'Длинное + кириллица' },
  { id: 'paused', label: 'Пауза' },
  { id: 'muted', label: 'Muted' },
  { id: 'live', label: 'Live (без длит.)' },
  { id: 'broken', label: 'Битая обложка' },
  { id: 'queue', label: 'Очередь +3' },
];

const activePreset = ref<PresetId>('playlist');

const applyPreset = (id: PresetId) => {
  activePreset.value = id;
  const now = Date.now();
  const base = {
    videoId: 'dev00000001',
    channelId: 'ch-dev',
    playId: `dev-${id}-${now}`,
    queueItemId: null as number | null,
    isPlaying: true,
    pausedAtSec: null as number | null,
    startedAt: now - 84_000,
    durationSec: 222,
  };

  if (id === 'playlist') {
    music.state = {
      current: {
        ...base,
        title: 'Midnight Drift',
        channelTitle: 'Lofi Harbor',
        thumbnail: COVER_PLAYLIST,
        source: 'playlist',
        requestedBy: null,
        playlistTitle: 'Night Coding Mix',
      },
      volume: 25,
      muted: false,
      queueCount: 0,
      pendingCount: 0,
      revision: 1,
    };
    return;
  }

  if (id === 'request') {
    music.state = {
      current: {
        ...base,
        title: 'Neon Skyline',
        channelTitle: 'Synthwave Collective',
        thumbnail: COVER_REQUEST,
        source: 'request',
        requestedBy: 'LuckyFoxViewer',
        playlistTitle: null,
        startedAt: now - 42_000,
        durationSec: 198,
      },
      volume: 50,
      muted: false,
      queueCount: 2,
      pendingCount: 1,
      revision: 2,
    };
    return;
  }

  if (id === 'long') {
    music.state = {
      current: {
        ...base,
        title: 'Очень длинное название трека с кириллицей и Ё/Й — Official Extended Remix (2026)',
        channelTitle: 'Большой Музыкальный Канал • Studio Sessions',
        thumbnail: COVER_REQUEST,
        source: 'request',
        requestedBy: 'VeryLongViewerNickname99',
        playlistTitle: null,
        startedAt: now - 110_000,
        durationSec: 345,
      },
      volume: 50,
      muted: false,
      queueCount: 5,
      pendingCount: 0,
      revision: 3,
    };
    return;
  }

  if (id === 'paused') {
    music.state = {
      current: {
        ...base,
        title: 'Quiet Rain Over Tokyo',
        channelTitle: 'Analog Tape',
        thumbnail: COVER_PLAYLIST,
        source: 'playlist',
        requestedBy: null,
        playlistTitle: 'Chill Focus',
        isPlaying: false,
        pausedAtSec: 96,
      },
      volume: 25,
      muted: false,
      queueCount: 1,
      pendingCount: 0,
      revision: 4,
    };
    return;
  }

  if (id === 'muted') {
    music.state = {
      current: {
        ...base,
        title: 'Glass Horizon',
        channelTitle: 'Echoes',
        thumbnail: COVER_PLAYLIST,
        source: 'request',
        requestedBy: 'ChatGuest',
        playlistTitle: null,
        startedAt: now - 55_000,
        durationSec: 210,
      },
      volume: 25,
      muted: true,
      queueCount: 2,
      pendingCount: 0,
      revision: 5,
    };
    return;
  }

  if (id === 'live') {
    music.state = {
      current: {
        ...base,
        title: '24/7 Synth & Lo-Fi Radio Stream',
        channelTitle: 'Fox Radio Station',
        thumbnail: COVER_LIVE,
        source: 'playlist',
        requestedBy: null,
        playlistTitle: 'Radio',
        durationSec: 0,
        startedAt: now - 312_000,
      },
      volume: 25,
      muted: false,
      queueCount: 3,
      pendingCount: 0,
      revision: 6,
    };
    return;
  }

  if (id === 'broken') {
    music.state = {
      current: {
        ...base,
        title: 'Fallback Thumbnail Track',
        channelTitle: 'Missing Art Records',
        thumbnail: 'data:image/png;base64,broken',
        source: 'playlist',
        requestedBy: null,
        playlistTitle: 'Default Playlist',
      },
      volume: 25,
      muted: false,
      queueCount: 0,
      pendingCount: 0,
      revision: 7,
    };
    return;
  }

  music.state = {
    current: {
      ...base,
      title: 'Starlight Express',
      channelTitle: 'City Pop Club',
      thumbnail: COVER_PLAYLIST,
      source: 'playlist',
      requestedBy: null,
      playlistTitle: 'Evening Drive',
      startedAt: now - 6_000,
      durationSec: 240,
    },
    volume: 25,
    muted: false,
    queueCount: 3,
    pendingCount: 0,
    revision: 8,
  };
};

applyPreset('playlist');

const box = ref<HTMLElement>();
const scale = ref(0.5);
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) scale.value = entry.contentRect.width / 1920;
  });
  if (box.value) observer.observe(box.value);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <main class="min-h-screen bg-bg px-6 py-6 font-quicksand text-sticker-ink">
    <header class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="text-2xl font-bold">Музыкальный виджет: превью</h1>

        <div class="flex gap-1.5" role="group" aria-label="Режим плеера">
          <button
            class="rounded-lg px-3 py-1.5 text-sm font-bold"
            :class="mode === 'full' ? 'bg-sticker-edge text-sticker-body' : 'bg-sticker-track text-sticker-ink'"
            @click="mode = 'full'"
          >
            Full
          </button>
          <button
            class="rounded-lg px-3 py-1.5 text-sm font-bold"
            :class="mode === 'minimal' ? 'bg-sticker-edge text-sticker-body' : 'bg-sticker-track text-sticker-ink'"
            @click="mode = 'minimal'"
          >
            Minimal
          </button>
        </div>

        <div class="flex gap-1.5" role="group" aria-label="Режим шапки справа">
          <button
            class="rounded-lg px-3 py-1.5 text-sm font-bold"
            :class="headerMode === 'full' ? 'bg-paper-blue text-sticker-body' : 'bg-sticker-track text-sticker-ink'"
            @click="headerMode = 'full'"
          >
            Шапка full
          </button>
          <button
            class="rounded-lg px-3 py-1.5 text-sm font-bold"
            :class="headerMode === 'minimal' ? 'bg-paper-blue text-sticker-body' : 'bg-sticker-track text-sticker-ink'"
            @click="headerMode = 'minimal'"
          >
            Шапка minimal
          </button>
        </div>

        <button
          class="rounded-lg bg-sticker-track px-3 py-1.5 text-sm font-bold text-sticker-ink"
          @click="bgTone = bgTone === 'dark' ? 'light' : 'dark'"
        >
          Фон: {{ bgTone === 'dark' ? 'тёмный' : 'светлый' }}
        </button>
      </div>

      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="preset in PRESETS"
          :key="preset.id"
          class="rounded-lg px-3 py-1.5 text-sm font-semibold"
          :class="activePreset === preset.id ? 'bg-paper-purple text-sticker-body' : 'bg-sticker-track/80 text-sticker-ink'"
          @click="applyPreset(preset.id)"
        >
          {{ preset.label }}
        </button>
      </div>
    </header>

    <!-- Живой макет 1920×1080 в точном масштабе с реальным ChatWidget-слотом и шапкой справа -->
    <div
      ref="box"
      class="relative mt-4 w-full overflow-hidden rounded-xl border-2 border-sticker-edge"
      :class="bgTone === 'dark' ? 'stage-dark' : 'stage-light'"
      :style="{ aspectRatio: '16 / 9' }"
    >
      <div class="absolute top-0 left-0 origin-top-left" :style="{ width: '1920px', height: '1080px', transform: `scale(${scale})` }">
        <!-- Плеер на реальном месте в scene.vue -->
        <div class="absolute top-3 left-3 z-10">
          <MusicWidget :mode="mode" />
        </div>

        <!-- Ориентир: верхняя шапка справа (точная высота 56px full / 38px minimal) -->
        <div
          v-if="headerMode === 'full'"
          class="absolute top-3 right-3 flex items-center gap-x-2"
        >
          <div class="flex h-14 w-36 items-center justify-center rounded-2xl border-2 border-sticker-edge bg-sticker-body text-sm font-bold text-sticker-muted">
            Bank !spin
          </div>
          <div class="flex h-14 w-80 items-center justify-center rounded-2xl border-2 border-sticker-edge bg-sticker-body text-sm font-bold text-sticker-muted">
            Stream XP (56px)
          </div>
        </div>
        <div
          v-else
          class="absolute top-3 right-3 flex h-9.5 w-80 items-center justify-center rounded-xl border border-sticker-edge/50 bg-sticker-body/92 text-xs font-bold text-sticker-muted shadow-[0_6px_18px_rgba(0,0,0,0.38)]"
        >
          Header minimal (38px)
        </div>

        <!-- Ориентир: Live chat под плеером (точная ширина w-100 = 400px, верх y = 211px) -->
        <div
          class="absolute bottom-36 left-3 flex h-181.25 w-100 flex-col rounded-2xl border-2 border-slate-600 bg-slate-700/30 pt-3"
        >
          <div class="flex items-center gap-x-2 px-3">
            <span class="size-4 rounded-full bg-rose-500" />
            <span class="font-quicksand text-xl text-white">Live chat (400px)</span>
          </div>
        </div>

        <!-- Полоса сравнения обоих режимов рядом по центру для быстрого взгляда -->
        <div class="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-start gap-6">
          <div class="flex flex-col gap-2">
            <span class="rounded bg-sticker-body/80 px-2 py-0.5 text-xs font-bold tracking-widest text-sticker-muted uppercase">
              Full (400px)
            </span>
            <MusicWidget mode="full" />
          </div>
          <div class="flex flex-col gap-2">
            <span class="rounded bg-sticker-body/80 px-2 py-0.5 text-xs font-bold tracking-widest text-sticker-muted uppercase">
              Minimal (38px)
            </span>
            <MusicWidget mode="minimal" />
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.stage-dark {
  background:
    radial-gradient(circle at 18% 12%, #2d3b52, transparent 46%),
    radial-gradient(circle at 82% 78%, #3a2b45, transparent 52%),
    #151922;
}
.stage-light {
  background:
    radial-gradient(circle at 20% 20%, #d8e2ec, transparent 50%),
    radial-gradient(circle at 80% 75%, #e8dce5, transparent 52%),
    #b7c2d0;
}
</style>
