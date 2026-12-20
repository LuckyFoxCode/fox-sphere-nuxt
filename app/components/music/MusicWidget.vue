<script setup lang="ts">
// Виджет плеера «Fox Radio» для оверлея: силуэт с верхним язычком (folder-tab) в стиле
// графитовых наклеек из docs/DESIGN.md (овсяный контур 2px, зерно, 40 ячеек прогресса, без свечения).
import { computeTrackProgress, formatTrackTime } from '#shared/music';

const music = useMusicStore();
const current = computed(() => music.state.current);

const nowMs = ref(Date.now());
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  timer = setInterval(() => {
    nowMs.value = Date.now();
  }, 250);
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

const progress = computed(() => {
  if (!current.value) return { elapsedSec: 0, durationSec: 0, ratio: 0 };
  return computeTrackProgress(current.value, nowMs.value);
});

const clockText = computed(() => {
  const d = new Date(nowMs.value);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
});

const isRequest = computed(() => current.value?.source === 'request');
const tabLabel = computed(() => (isRequest.value ? 'REQUEST' : clockText.value));
const sourceLine = computed(() => {
  if (!current.value) return '';
  if (isRequest.value && current.value.requestedBy) return `ЗАКАЗ @${current.value.requestedBy}`;
  return current.value.playlistTitle || 'PLAYLIST';
});
</script>

<template>
  <Transition name="music-fade">
    <div
      v-if="current"
      class="music-card w-88 font-quicksand transition-opacity duration-300"
      :class="current.isPlaying ? 'opacity-100' : 'opacity-75'"
    >
      <!-- Верхний силуэт с двумя язычками: графитовый «Fox Radio» слева и бумажный бейдж справа -->
      <div class="relative flex items-end pl-0.5 pr-3">
        <!-- Левый графитовый язычок -->
        <div
          class="music-grain relative z-10 flex items-center gap-2 rounded-t-2xl border-2 border-b-0 border-sticker-edge bg-sticker-body px-3.5 pt-2 pb-1.5"
        >
          <span class="flex size-5 items-center justify-center rounded-full bg-sticker-edge text-sticker-body">
            <!-- Рисованная нота (stroke-width 1.8, без эмодзи) -->
            <svg viewBox="0 0 20 20" fill="none" class="size-3.5" aria-hidden="true">
              <path
                d="M8 14.5V5.5L15.5 4V13"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle cx="6.2" cy="14.7" r="2.1" fill="currentColor" />
              <circle cx="13.7" cy="13.2" r="2.1" fill="currentColor" />
            </svg>
          </span>
          <span class="text-sm font-bold tracking-tight text-sticker-ink">Fox Radio</span>
        </div>

        <!-- Правый бумажный язычок (фиолетовая бумага для заказа, мятная для плейлиста) -->
        <div
          class="-ml-2 mb-0 flex items-center rounded-t-xl border-2 border-b-0 border-sticker-edge px-3.5 pt-1.5 pb-1 text-xs font-bold tracking-wider text-sticker-body tabular-nums"
          :class="isRequest ? 'bg-paper-purple' : 'bg-paper-cyan'"
        >
          {{ tabLabel }}
        </div>
      </div>

      <!-- Основное графитовое тело наклейки -->
      <div
        class="music-grain relative rounded-2xl rounded-tl-none border-2 border-sticker-edge bg-sticker-body px-3 pt-2.5 pb-3 text-sticker-ink shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
      >
        <!-- Внутренняя углублённая карточка трека -->
        <div
          class="flex items-center gap-3 rounded-xl border border-sticker-edge/25 bg-sticker-well p-2"
        >
          <img
            :src="current.thumbnail"
            :alt="current.title"
            class="size-15 shrink-0 rounded-lg border border-sticker-edge/20 object-cover"
          />
          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="flex items-center gap-1.5">
              <span
                class="inline-block size-1.5 shrink-0 rounded-full"
                :class="isRequest ? 'bg-sticker-mint' : 'bg-sticker-rose'"
              />
              <span
                class="truncate font-rubik text-[10px] font-bold tracking-[0.14em] uppercase"
                :class="isRequest ? 'text-sticker-mint' : 'text-sticker-muted'"
              >
                {{ sourceLine }}
              </span>
            </div>
            <div class="truncate font-rubik text-[15px] leading-tight font-bold text-sticker-ink">
              {{ current.title }}
            </div>
            <div class="truncate font-rubik text-xs font-medium text-sticker-muted">
              {{ current.channelTitle }}
            </div>
          </div>
        </div>

        <!-- Прогресс-бар в стиле 40 плоских ячеек (DESIGN.md) -->
        <div v-if="progress.durationSec > 0" class="mt-2.5 space-y-1">
          <div class="relative h-2.5 w-full overflow-hidden rounded-full bg-sticker-track">
            <div
              class="relative h-full bg-sticker-rose transition-[width] duration-250 ease-linear"
              :style="{ width: `${progress.ratio * 100}%` }"
            >
              <span
                v-if="progress.ratio > 0.02"
                class="absolute top-0 right-0 h-full w-2 bg-sticker-mint"
              />
            </div>
            <!-- Сетка 40 ячеек поверх заливки -->
            <div class="pointer-events-none absolute inset-0 grid grid-cols-40">
              <span v-for="i in 40" :key="i" class="border-r-2 border-sticker-body last:border-r-0" />
            </div>
          </div>

          <div class="flex items-center justify-between text-[11px] font-bold text-sticker-muted tabular-nums">
            <span>{{ formatTrackTime(progress.elapsedSec) }}</span>
            <span class="font-rubik text-[10px] tracking-[0.14em] uppercase">
              <template v-if="!current.isPlaying">PAUSED</template>
              <template v-else-if="music.state.queueCount > 0">QUEUE +{{ music.state.queueCount }}</template>
            </span>
            <span>{{ formatTrackTime(progress.durationSec) }}</span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.music-grain::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background-image: radial-gradient(var(--sticker-edge) 0.6px, transparent 0.6px);
  background-size: 3px 3px;
  opacity: 0.12;
}

.music-fade-enter-active,
.music-fade-leave-active {
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

.music-fade-enter-from,
.music-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
