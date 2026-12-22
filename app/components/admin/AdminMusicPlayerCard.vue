<script setup lang="ts">
// Карточка плеера в /admin/music: текущий трек, прогресс, громкость, встроенный YouTube и быстрый заказ.
import { computeTrackProgress, formatTrackTime, type MusicAdminSnapshot } from '#shared/music';

const props = defineProps<{
  snapshot: MusicAdminSnapshot;
  nowMs: number;
  busy: string | null;
  playHere: boolean;
  bgVolume: number;
  reqVolume: number;
}>();

const emit = defineEmits<{
  'update:playHere': [value: boolean];
  'update:bgVolume': [value: number];
  'update:reqVolume': [value: number];
  volumeInput: [];
  togglePlay: [];
  skip: [];
  toggleMute: [];
  ended: [playId: string];
  submitQuick: [input: string, clear: () => void];
}>();

const quickInput = ref('');
const current = computed(() => props.snapshot.state.current ?? null);
const progress = computed(() => {
  if (!current.value) return { elapsedSec: 0, durationSec: 0, ratio: 0 };
  return computeTrackProgress(current.value, props.nowMs);
});

const onSubmitQuick = () => {
  const value = quickInput.value.trim();
  if (!value) return;
  emit('submitQuick', value, () => {
    quickInput.value = '';
  });
};
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-disc-3" class="size-5 text-primary" />
          <span class="text-lg font-semibold text-highlighted">Плеер</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs text-muted">Звук на этом устройстве</span>
          <USwitch :model-value="playHere" @update:model-value="emit('update:playHere', $event)" />
        </div>
      </div>
    </template>

    <div class="space-y-4">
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

      <div class="flex flex-wrap items-center gap-2">
        <UButton
          color="primary"
          :icon="current?.isPlaying ? 'i-lucide-pause' : 'i-lucide-play'"
          :loading="busy === 'play'"
          @click="emit('togglePlay')"
        >
          {{ current?.isPlaying ? 'Пауза' : 'Играть' }}
        </UButton>
        <UButton
          color="neutral"
          variant="subtle"
          icon="i-lucide-skip-forward"
          :loading="busy === 'skip'"
          @click="emit('skip')"
        >
          Скип
        </UButton>
        <UButton
          :color="snapshot.settings.muted ? 'error' : 'neutral'"
          variant="soft"
          :icon="snapshot.settings.muted ? 'i-lucide-volume-x' : 'i-lucide-volume-2'"
          @click="emit('toggleMute')"
        >
          {{ snapshot.settings.muted ? 'Звук выкл' : 'Mute' }}
        </UButton>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <div class="space-y-1">
          <div class="flex items-center justify-between text-xs text-muted">
            <span>Громкость фона</span>
            <span class="tabular-nums">{{ bgVolume }}%</span>
          </div>
          <input
            :value="bgVolume"
            type="range"
            min="0"
            max="100"
            class="w-full accent-primary"
            @input="(e) => { emit('update:bgVolume', Number((e.target as HTMLInputElement).value)); emit('volumeInput'); }"
          />
        </div>
        <div class="space-y-1">
          <div class="flex items-center justify-between text-xs text-muted">
            <span>Громкость заказов</span>
            <span class="tabular-nums">{{ reqVolume }}%</span>
          </div>
          <input
            :value="reqVolume"
            type="range"
            min="0"
            max="100"
            class="w-full accent-primary"
            @input="(e) => { emit('update:reqVolume', Number((e.target as HTMLInputElement).value)); emit('volumeInput'); }"
          />
        </div>
      </div>

      <AdminYouTubePlayer
        :enabled="playHere"
        :current="current"
        :volume="snapshot.state.volume"
        :muted="snapshot.settings.muted"
        @ended="emit('ended', $event)"
      />

      <form class="flex gap-2 pt-1" @submit.prevent="onSubmitQuick">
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
</template>
