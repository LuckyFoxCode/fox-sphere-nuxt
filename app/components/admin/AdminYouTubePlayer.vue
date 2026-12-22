<script setup lang="ts">
// Встроенный YouTube IFrame Player для вкладки админки: проигрывает звук через браузер стримера
// (с его блокировщиком рекламы, без рекламы в OBS). Отключается тумблером на телефоне/пульте.
import { computeTrackProgress, type MusicNowPlaying } from '#shared/music';

const props = defineProps<{
  enabled: boolean;
  current: MusicNowPlaying | null;
  volume: number;
  muted: boolean;
}>();

const emit = defineEmits<{
  ended: [playId: string];
  autoplayBlocked: [blocked: boolean];
}>();

type YtPlayer = {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  getPlayerState: () => number;
  destroy: () => void;
};

type YtWindow = Window & {
  YT?: {
    Player: new (
      el: HTMLElement,
      opts: {
        width?: string | number;
        height?: string | number;
        playerVars?: Record<string, string | number>;
        events?: {
          onReady?: () => void;
          onStateChange?: (e: { data: number }) => void;
          onError?: () => void;
        };
      },
    ) => YtPlayer;
    PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
  };
  onYouTubeIframeAPIReady?: () => void;
  __foxYtApiPromise?: Promise<void>;
};

const loadYtApi = (): Promise<void> => {
  const win = window as YtWindow;
  if (win.YT?.Player) return Promise.resolve();
  if (win.__foxYtApiPromise) return win.__foxYtApiPromise;
  win.__foxYtApiPromise = new Promise<void>((resolve) => {
    const prev = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    document.head.appendChild(script);
  });
  return win.__foxYtApiPromise;
};

const hostEl = ref<HTMLElement | null>(null);
let player: YtPlayer | null = null;
let ready = false;
let loadedPlayId: string | null = null;
let endedSentFor: string | null = null;

const applyVolume = () => {
  if (!player || !ready) return;
  player.setVolume(Math.max(0, Math.min(100, Math.round(props.volume))));
  if (props.muted) player.mute();
  else player.unMute();
};

const syncTrack = () => {
  if (!player || !ready) return;
  applyVolume();
  const track = props.current;
  if (!track) {
    loadedPlayId = null;
    player.stopVideo();
    return;
  }
  const { elapsedSec } = computeTrackProgress(track, Date.now());
  if (loadedPlayId !== track.playId) {
    loadedPlayId = track.playId;
    endedSentFor = null;
    if (track.isPlaying) {
      player.loadVideoById({ videoId: track.videoId, startSeconds: Math.floor(elapsedSec) });
    } else {
      player.cueVideoById({ videoId: track.videoId, startSeconds: Math.floor(elapsedSec) });
    }
    return;
  }
  if (track.isPlaying) player.playVideo();
  else player.pauseVideo();
};

const destroyPlayer = () => {
  ready = false;
  loadedPlayId = null;
  endedSentFor = null;
  player?.destroy();
  player = null;
};

const mountPlayer = async () => {
  if (!props.enabled || !hostEl.value || player) return;
  await loadYtApi();
  if (!props.enabled || !hostEl.value || player) return;
  const win = window as YtWindow;
  if (!win.YT?.Player) return;
  player = new win.YT.Player(hostEl.value, {
    width: '100%',
    height: '100%',
    playerVars: {
      autoplay: 1,
      controls: 1,
      rel: 0,
      modestbranding: 1,
      origin: window.location.origin,
    },
    events: {
      onReady: () => {
        ready = true;
        syncTrack();
      },
      onStateChange: (e) => {
        if (e.data === 1) emit('autoplayBlocked', false);
        // 0 = ENDED
        if (e.data === 0 && props.current && endedSentFor !== props.current.playId) {
          endedSentFor = props.current.playId;
          emit('ended', props.current.playId);
        }
      },
      onError: () => {
        if (props.current && endedSentFor !== props.current.playId) {
          endedSentFor = props.current.playId;
          emit('ended', props.current.playId);
        }
      },
    },
  });
};

watch(
  () => props.enabled,
  (on) => {
    if (on) void nextTick(() => mountPlayer());
    else destroyPlayer();
  },
);

watch(
  () => [props.current?.playId, props.current?.isPlaying, props.current?.startedAt],
  () => syncTrack(),
);

watch(
  () => [props.volume, props.muted],
  () => applyVolume(),
);

onMounted(() => {
  if (props.enabled) void mountPlayer();
});

onBeforeUnmount(destroyPlayer);
</script>

<template>
  <div v-if="enabled" class="w-full max-w-80 overflow-hidden rounded-lg border border-default bg-elevated">
    <div class="aspect-video w-full">
      <div ref="hostEl" class="h-full w-full" />
    </div>
  </div>
</template>
