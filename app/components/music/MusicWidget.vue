<script setup lang="ts">
// Виджет плеера музыки для оверлея в теме Fox Glass (docs/DESIGN.md).
// Два режима, переключаются в админке независимо от шапки:
// - full: компактная горизонтальная стеклянная карточка (как в ProtoVariantHybrid.vue) с полосой 2px снизу;
// - minimal: тонкая стеклянная плашка h-9.5 (вровень с OverlayHeader minimal) на 1 строку с полосой 2px снизу.
import { computeTrackProgress, formatTrackTime } from '#shared/music';
import type { MusicMode } from '#shared/widgets';

const { mode = 'full' } = defineProps<{ mode?: MusicMode }>();

const music = useMusicStore();
const current = computed(() => music.state.current);
const isMuted = computed(() => music.state.muted);
const isPaused = computed(() => Boolean(current.value && !current.value.isPlaying));
const isRequest = computed(() => current.value?.source === 'request');

const nowMs = shallowRef(Date.now());
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  timer = setInterval(() => {
    nowMs.value = Date.now();
  }, 1000);
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

const thumbFailed = shallowRef(false);
watch(
  () => current.value?.thumbnail,
  () => {
    thumbFailed.value = false;
  },
);
const showThumb = computed(() => Boolean(current.value?.thumbnail) && !thumbFailed.value);

const progress = computed(() => {
  if (!current.value) return { elapsedSec: 0, durationSec: 0, ratio: 0 };
  return computeTrackProgress(current.value, nowMs.value);
});

const isLive = computed(() => progress.value.durationSec <= 0);
const elapsedText = computed(() => formatTrackTime(progress.value.elapsedSec));
const durationText = computed(() => formatTrackTime(progress.value.durationSec));
const minimalTimeWidth = computed(() => (elapsedText.value.length > 5 ? 'w-14' : 'w-10'));

const sourceLabel = computed(() => {
  if (!current.value) return '';
  if (isRequest.value) {
    return current.value.requestedBy ? `REQ @${current.value.requestedBy}` : 'REQ';
  }
  return current.value.playlistTitle?.trim() || 'PLAYLIST';
});

const metaLine = computed(() => {
  if (!current.value) return '';
  const artist = current.value.channelTitle.trim();
  return artist ? `${artist} · ${sourceLabel.value}` : sourceLabel.value;
});

const minimalTrackText = computed(() => {
  if (!current.value) return '';
  const artist = current.value.channelTitle.trim();
  return artist ? `${current.value.title} — ${artist}` : current.value.title;
});

const ariaLabel = computed(() => {
  if (!current.value) return '';
  const parts = [`Now playing: ${current.value.title}`];
  if (current.value.channelTitle) parts.push(`by ${current.value.channelTitle}`);
  if (isRequest.value && current.value.requestedBy) parts.push(`requested by ${current.value.requestedBy}`);
  if (isMuted.value) parts.push('muted');
  else if (isPaused.value) parts.push('paused');
  if (music.state.queueCount > 0) parts.push(`${music.state.queueCount} in queue`);
  return parts.join(', ');
});
</script>

<template>
  <Transition name="music-fade" mode="out-in">
    <!-- Минимальный режим: тонкая стеклянная плашка h-9.5 (38px), на одной горизонтали с OverlayHeader minimal -->
    <GlassFrame
      v-if="current && mode === 'minimal'"
      key="minimal"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-label="ariaLabel"
      class="flex h-9.5 w-fit max-w-100 items-center gap-x-2 overflow-hidden rounded-xl pr-3 pl-2"
    >
      <Transition name="music-track" mode="out-in">
        <div :key="current.playId" class="flex min-w-0 flex-1 items-center gap-x-2">
          <div
            class="relative flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md bg-zinc-950/70 ring-1 ring-amber-200/20"
          >
            <img
              v-if="showThumb"
              :src="current.thumbnail"
              alt=""
              aria-hidden="true"
              class="size-full object-cover transition-[filter] duration-200"
              :class="isPaused ? 'grayscale-[65%] brightness-75' : ''"
              @error="thumbFailed = true"
            />
            <IconNote v-else class="size-3.5 text-zinc-400" />
            <span
              v-if="isPaused && showThumb"
              aria-hidden="true"
              class="absolute inset-0 flex items-center justify-center bg-zinc-950/60 text-white"
            >
              <IconPause class="size-2.5" />
            </span>
          </div>

          <div class="min-w-0 flex-1 text-[13px] leading-none font-semibold text-white">
            <MarqueeText :text="minimalTrackText" :pause="isPaused" :speed-px-per-sec="32" />
          </div>

          <div class="flex shrink-0 items-center">
            <span v-if="isMuted" class="inline-flex items-center text-zinc-300" title="Muted">
              <IconVolumeOff class="size-4" />
            </span>
            <span v-else-if="isPaused" class="inline-flex items-center text-zinc-300" title="Paused">
              <IconPause class="size-3" />
            </span>
            <span
              v-else-if="isRequest && current.requestedBy"
              class="max-w-28 truncate rounded bg-amber-200/14 px-1.5 py-0.5 text-[10.5px] leading-none font-semibold text-glass-brass-soft"
            >
              @{{ current.requestedBy }}
            </span>
            <span
              v-else-if="isRequest"
              class="rounded bg-amber-200/14 px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wider text-glass-brass-soft uppercase"
            >
              REQ
            </span>
            <span
              v-else-if="!isLive"
              class="fox-mono inline-block text-right text-xs leading-none font-medium text-zinc-200"
              :class="minimalTimeWidth"
            >
              {{ elapsedText }}
            </span>
            <span v-else class="inline-flex items-center gap-x-1 text-[10px] leading-none font-semibold tracking-[0.12em] text-emerald-300 uppercase">
              <span class="fox-live-dot size-1.5 rounded-full bg-emerald-300" />
              LIVE
            </span>
          </div>
        </div>
      </Transition>

      <div v-if="!isLive" aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
        <div
          class="h-full w-full origin-left transition-transform duration-1000 ease-linear"
          :class="isPaused ? 'bg-zinc-400/70' : 'bg-linear-to-r from-glass-xp-from to-glass-xp-via'"
          :style="{ transform: `scaleX(${progress.ratio})` }"
        />
      </div>
    </GlassFrame>

    <!-- Полный режим: компактная горизонтальная карточка Fox Glass -->
    <GlassFrame
      v-else-if="current"
      key="full"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-label="ariaLabel"
      class="flex w-92 items-center gap-3 overflow-hidden rounded-xl p-2"
    >
      <Transition name="music-track" mode="out-in">
        <div :key="current.playId" class="flex min-w-0 flex-1 items-center gap-3">
          <div
            class="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-950/70 ring-1 ring-amber-200/20"
          >
            <img
              v-if="showThumb"
              :src="current.thumbnail"
              alt=""
              aria-hidden="true"
              class="size-full object-cover transition-[filter] duration-200"
              :class="isPaused ? 'grayscale-[65%] brightness-75' : ''"
              @error="thumbFailed = true"
            />
            <IconNote v-else class="size-5 text-zinc-400" />
            <span
              v-if="isPaused && showThumb"
              aria-hidden="true"
              class="absolute inset-0 flex items-center justify-center bg-zinc-950/60 text-white"
            >
              <IconPause class="size-4" />
            </span>
          </div>

          <div class="min-w-0 flex-1 pr-1">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0 flex-1 text-[13.5px] leading-tight font-semibold tracking-tight text-white">
                <MarqueeText :text="current.title" :pause="isPaused" />
              </div>

              <div class="flex shrink-0 items-center gap-1">
                <span
                  v-if="isMuted"
                  class="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wider text-zinc-200 uppercase"
                >
                  <IconVolumeOff class="size-2.5" />
                  Mute
                </span>
                <span
                  v-else-if="isPaused"
                  class="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wider text-zinc-200 uppercase"
                >
                  <IconPause class="size-2.5" />
                  Pause
                </span>
                <span
                  v-else-if="isRequest"
                  class="rounded bg-amber-200/14 px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wider text-glass-brass-soft uppercase"
                >
                  Req
                </span>
                <span
                  v-if="music.state.queueCount > 0"
                  class="fox-mono rounded bg-white/10 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-zinc-300"
                >
                  +{{ music.state.queueCount }}
                </span>
              </div>
            </div>

            <div class="mt-0.5 flex items-center justify-between gap-2 text-[11px] leading-tight text-zinc-300/80">
              <span class="truncate">{{ metaLine }}</span>
              <span v-if="!isLive" class="fox-mono shrink-0 text-zinc-200" :title="`${elapsedText} / ${durationText}`">
                {{ elapsedText }}
              </span>
              <span v-else class="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold tracking-[0.12em] text-emerald-300 uppercase">
                <span class="fox-live-dot size-1.5 rounded-full bg-emerald-300" />
                Live
              </span>
            </div>
          </div>
        </div>
      </Transition>

      <div v-if="!isLive" aria-hidden="true" class="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-white/10">
        <div
          class="h-full w-full origin-left transition-transform duration-1000 ease-linear"
          :class="isPaused ? 'bg-zinc-400/70' : 'bg-linear-to-r from-glass-xp-from to-glass-xp-via'"
          :style="{ transform: `scaleX(${progress.ratio})` }"
        />
      </div>
    </GlassFrame>
  </Transition>
</template>
