<script setup lang="ts">
// Виджет плеера музыки для оверлея в стиле «графитовых наклеек» (docs/DESIGN.md).
// Два режима, переключаются в админке независимо от шапки:
// - full: карточка StickerFrame шириной w-100 (вровень с ChatWidget), без верхних вкладок и часов, 28 ячеек прогресса;
// - minimal: тонкая плашка h-9.5 (вровень с OverlayHeader minimal) на 1 строку с гладкой полосой 2px снизу.
import { computeTrackProgress, formatTrackTime } from '#shared/music';
import type { MusicMode } from '#shared/widgets';

const { mode = 'full' } = defineProps<{ mode?: MusicMode }>();

const MUSIC_CELLS = 28;

const music = useMusicStore();
const current = computed(() => music.state.current);
const isMuted = computed(() => music.state.muted);
const isPaused = computed(() => Boolean(current.value && !current.value.isPlaying));
const isRequest = computed(() => current.value?.source === 'request');

const nowMs = ref(Date.now());
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  timer = setInterval(() => {
    nowMs.value = Date.now();
  }, 1000);
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

const thumbFailed = ref(false);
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

const filledCells = computed(() => {
  if (progress.value.ratio <= 0) return 0;
  return Math.max(1, Math.min(MUSIC_CELLS, Math.round(progress.value.ratio * MUSIC_CELLS)));
});

const cellClass = (index: number): string => {
  if (index > filledCells.value) return 'bg-sticker-track';
  if (index === filledCells.value) return isPaused.value ? 'bg-sticker-muted' : 'bg-sticker-mint';
  return 'bg-sticker-rose';
};

const sourceLabel = computed(() => {
  if (!current.value) return '';
  if (isRequest.value) {
    return current.value.requestedBy ? `REQUEST @${current.value.requestedBy}` : 'REQUEST';
  }
  return current.value.playlistTitle?.trim() || 'PLAYLIST';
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
    <!-- Минимальный режим: тонкая плашка h-9.5 (38px), на одной горизонтали с OverlayHeader minimal -->
    <div
      v-if="current && mode === 'minimal'"
      key="minimal"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-label="ariaLabel"
      class="relative flex h-9.5 w-fit max-w-100 items-center gap-x-2 overflow-hidden rounded-xl border border-sticker-edge/50 bg-sticker-body/92 pr-3 pl-2 font-quicksand text-sticker-ink shadow-[0_6px_18px_rgba(0,0,0,0.38)] backdrop-blur-xs"
    >
      <!-- Мини-обложка с fallback и маркером паузы -->
      <div
        class="relative flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md border border-sticker-edge/25 bg-sticker-well"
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
        <IconNote v-else class="size-3.5 text-sticker-muted" />
        <span
          v-if="isPaused && showThumb"
          aria-hidden="true"
          class="absolute inset-0 flex items-center justify-center bg-sticker-well/55 text-sticker-ink"
        >
          <IconPause class="size-2.5" />
        </span>
      </div>

      <!-- Одна строка: название — автор (бегущая строка только при переполнении) -->
      <div class="min-w-0 flex-1 text-[13px] leading-none font-bold text-sticker-ink">
        <MarqueeText :text="minimalTrackText" :pause="isPaused" :speed-px-per-sec="32" />
      </div>

      <!-- Один правый слот по приоритету: mute > pause > заказ > время/LIVE -->
      <div class="flex shrink-0 items-center">
        <span v-if="isMuted" class="inline-flex items-center text-sticker-muted" title="Muted">
          <IconVolumeOff class="size-4" />
        </span>
        <span v-else-if="isPaused" class="inline-flex items-center text-sticker-muted" title="Paused">
          <IconPause class="size-3" />
        </span>
        <span
          v-else-if="isRequest && current.requestedBy"
          class="max-w-28 truncate rounded-md bg-paper-purple px-1.5 py-0.5 text-[11px] leading-none font-bold text-sticker-body"
        >
          @{{ current.requestedBy }}
        </span>
        <span v-else-if="isRequest" class="rounded-md bg-paper-purple px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-[0.08em] text-sticker-body uppercase">
          REQ
        </span>
        <span
          v-else-if="!isLive"
          class="inline-block text-right text-xs leading-none font-bold text-sticker-muted tabular-nums"
          :class="minimalTimeWidth"
        >
          {{ elapsedText }}
        </span>
        <span v-else class="inline-flex items-center gap-x-1 text-[10px] leading-none font-bold tracking-[0.12em] text-sticker-mint uppercase">
          <span class="size-1.5 rounded-full bg-sticker-mint" />
          LIVE
        </span>
      </div>

      <!-- Гладкая полоса 2px по нижнему краю (GPU-анимация через scaleX) -->
      <div v-if="!isLive" aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-sticker-track/70">
        <div
          class="h-full w-full origin-left transition-transform duration-1000 ease-linear"
          :class="isPaused ? 'bg-sticker-muted' : 'bg-sticker-rose'"
          :style="{ transform: `scaleX(${progress.ratio})` }"
        />
      </div>
    </div>

    <!-- Полный режим: цельная наклейка StickerFrame шириной w-100 (вровень с ChatWidget) -->
    <StickerFrame
      v-else-if="current"
      key="full"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-label="ariaLabel"
      class="w-100 flex-col items-stretch gap-y-2.5 p-3"
    >
      <div class="flex items-center gap-x-3">
        <!-- Обложка 64×64 с fallback и иконкой паузы без снижения прозрачности всей карточки -->
        <div
          class="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sticker-edge/25 bg-sticker-well"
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
          <IconNote v-else class="size-7 text-sticker-muted" />
          <span
            v-if="isPaused && showThumb"
            aria-hidden="true"
            class="absolute inset-0 flex items-center justify-center bg-sticker-well/55 text-sticker-ink"
          >
            <IconPause class="size-5" />
          </span>
        </div>

        <!-- Метаданные: источник/статусы, название, автор -->
        <div class="flex min-w-0 flex-1 flex-col gap-y-1">
          <div class="flex items-center justify-between gap-x-2">
            <span
              v-if="isRequest"
              class="min-w-0 truncate rounded-md bg-paper-purple px-1.5 py-0.5 text-[10px] leading-tight font-bold tracking-[0.1em] text-sticker-body uppercase"
            >
              {{ sourceLabel }}
            </span>
            <span
              v-else
              class="min-w-0 truncate text-[10px] leading-tight font-bold tracking-[0.15em] text-sticker-muted uppercase"
            >
              {{ sourceLabel }}
            </span>

            <div class="flex shrink-0 items-center gap-x-1.5">
              <span
                v-if="isMuted"
                class="inline-flex items-center gap-x-1 rounded-md bg-sticker-track px-1.5 py-0.5 text-[10px] leading-tight font-bold tracking-[0.08em] text-sticker-ink uppercase"
              >
                <IconVolumeOff class="size-3" />
                MUTED
              </span>
              <span
                v-else-if="isPaused"
                class="inline-flex items-center gap-x-1 rounded-md bg-sticker-track px-1.5 py-0.5 text-[10px] leading-tight font-bold tracking-[0.08em] text-sticker-ink uppercase"
              >
                <IconPause class="size-2.5" />
                PAUSED
              </span>
              <span
                v-if="music.state.queueCount > 0"
                class="inline-block min-w-7 rounded-md bg-sticker-track px-1.5 py-0.5 text-center text-[10px] leading-tight font-bold tracking-[0.08em] text-sticker-muted uppercase tabular-nums"
              >
                +{{ music.state.queueCount }}
              </span>
            </div>
          </div>

          <div class="text-base leading-tight font-bold text-sticker-ink">
            <MarqueeText :text="current.title" :pause="isPaused" />
          </div>

          <div class="truncate text-xs leading-tight font-medium text-sticker-muted">
            {{ current.channelTitle }}
          </div>
        </div>
      </div>

      <!-- Прогресс: 28 дискретных ячеек (как в StreamXpWidget) или стабильная строка LIVE -->
      <div v-if="!isLive" class="flex flex-col gap-y-1.5">
        <div aria-hidden="true" class="flex h-2 w-full items-center gap-0.5">
          <div
            v-for="index in MUSIC_CELLS"
            :key="index"
            class="h-full flex-1 rounded-xs transition-colors duration-500 ease-out"
            :class="cellClass(index)"
          />
        </div>
        <div class="flex items-center justify-between text-[11px] leading-none font-bold text-sticker-muted tabular-nums">
          <span class="inline-block" :class="elapsedText.length > 5 ? 'min-w-12' : 'min-w-9'">{{ elapsedText }}</span>
          <span class="inline-block text-right" :class="durationText.length > 5 ? 'min-w-12' : 'min-w-9'">{{ durationText }}</span>
        </div>
      </div>

      <div
        v-else
        class="flex items-center justify-between border-t border-sticker-edge/15 pt-2 text-[11px] leading-none font-bold tabular-nums"
      >
        <span class="inline-flex items-center gap-x-1.5 tracking-[0.14em] text-sticker-mint uppercase">
          <span class="size-1.5 rounded-full bg-sticker-mint" />
          LIVE
        </span>
        <span class="inline-block text-right text-sticker-muted" :class="elapsedText.length > 5 ? 'min-w-12' : 'min-w-9'">{{ elapsedText }}</span>
      </div>
    </StickerFrame>
  </Transition>
</template>
