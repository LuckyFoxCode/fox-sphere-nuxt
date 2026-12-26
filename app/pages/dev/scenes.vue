<script setup lang="ts">
// Превью всех 5 сцен OBS (Starting, BRB, Chatting, Ending, Secrets) в стиле Fox Glass (1920×1080).
// К сокету не подключается: наполняет Pinia-сторы моковыми данными на время просмотра.
import type { SeasonId, SeasonIntensity } from '#shared/seasons';
import type { HeaderMode, MusicMode } from '#shared/widgets';
import { createScenePreviewData } from '~/utils/scenePreview';
import type { SceneSeasonOverride } from '~/components/scenes/SceneSeason.vue';

useHead({ title: 'Сцены OBS: превью Fox Glass' });

type SceneKey = 'starting' | 'brb' | 'chatting' | 'ending' | 'secrets';

const SCENES: { key: SceneKey; label: string; route: string }[] = [
  { key: 'starting', label: 'Starting', route: '/overlay/starting' },
  { key: 'brb', label: 'BRB', route: '/overlay/brb' },
  { key: 'chatting', label: 'Chatting', route: '/overlay/chatting' },
  { key: 'ending', label: 'Ending', route: '/overlay/ending' },
  { key: 'secrets', label: 'Secrets', route: '/overlay/secrets' },
];

const SEASONS: { value: SeasonId | 'none'; label: string }[] = [
  { value: 'none', label: 'Без сезона' },
  { value: 'christmas', label: 'Рождество' },
  { value: 'valentine', label: 'Валентин' },
  { value: 'affiliate', label: 'Affiliate' },
  { value: 'birthday', label: 'День рождения' },
];

const route = useRoute();
const router = useRouter();

const isSceneKey = (value: unknown): value is SceneKey =>
  typeof value === 'string' && SCENES.some((s) => s.key === value);

const scene = computed<SceneKey>(() => (isSceneKey(route.query.scene) ? route.query.scene : 'starting'));
const selectScene = (key: SceneKey) => router.replace({ query: { ...route.query, scene: key } });

const season = ref<SeasonId | 'none'>('none');
const intensity = ref<SeasonIntensity>('full');
const musicMode = ref<MusicMode>('full');
const headerMode = ref<HeaderMode>('full');
const showTimer = ref(true);
const showTask = ref(true);
const showCounter = ref(true);
const showCamPlaceholder = ref(true);
const invitePreview = ref<'none' | 'duel' | 'tower-party'>('none');

const seasonOverride = computed<SceneSeasonOverride | null>(() =>
  season.value === 'none' ? null : { id: season.value, intensity: intensity.value },
);

const activeSceneMeta = computed(() => SCENES.find((s) => s.key === scene.value) ?? SCENES[0]!);

const preview = createScenePreviewData();

const musicStore = useMusicStore();
const bankStore = useBankStore();
const streamStore = useStreamStore();
const timerStore = useTimerStore();
const followGoalStore = useFollowGoalStore();
const taskStore = useTaskStore();
const counterStore = useCounterStore();
const inviteStore = useInviteStore();

const applyInvite = () => {
  if (invitePreview.value === 'none') {
    inviteStore.onUpdate(null);
    return;
  }
  inviteStore.onUpdate({
    id: Date.now(),
    kind: invitePreview.value,
    from: 'LuckyFox',
    to: invitePreview.value === 'duel' ? 'RivalFox' : 'TankAlly',
    expiresAt: Date.now() + 60_000,
    durationMs: 60_000,
    command: '!accept',
    ...(invitePreview.value === 'tower-party' ? { floor: 50 } : {}),
  });
};

const applyTimer = () => {
  if (!showTimer.value) {
    timerStore.onStop();
    return;
  }
  const title = scene.value === 'brb' ? 'Back in' : scene.value === 'secrets' ? 'Back shortly' : 'Starting soon';
  const color = scene.value === 'brb' ? 'blue' : scene.value === 'secrets' ? 'red' : 'amber';
  timerStore.onStart({
    title,
    color,
    endsAt: Date.now() + preview.timerSeconds * 1000,
  });
};

const applyTask = () => {
  taskStore.onUpdate(showTask.value ? preview.task : null);
};

const applyCounter = () => {
  counterStore.onUpdate(showCounter.value ? preview.counter : null);
};

const seedStores = () => {
  musicStore.onUpdate({
    current: { ...preview.music, startedAt: Date.now() - 86_000 },
    volume: 30,
    muted: false,
    queueCount: 2,
    pendingCount: 0,
    revision: 1,
  });
  bankStore.onUpdate({ jackpotTotal: preview.bank });
  streamStore.onUpdate(preview.stream);
  followGoalStore.onUpdate(preview.followGoal);
  applyTimer();
  applyTask();
  applyCounter();
};

watch([showTimer, scene], () => {
  applyTimer();
});

watch(showTask, () => {
  applyTask();
});

watch(showCounter, () => {
  applyCounter();
});

watch(invitePreview, () => {
  applyInvite();
});

const box = ref<HTMLElement>();
const scale = ref(0.5);
let observer: ResizeObserver | undefined;

onMounted(() => {
  seedStores();
  observer = new ResizeObserver(([entry]) => {
    if (entry) scale.value = entry.contentRect.width / 1920;
  });
  if (box.value) observer.observe(box.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  timerStore.onStop();
  taskStore.onUpdate(null);
  counterStore.onUpdate(null);
  inviteStore.onUpdate(null);
});

const btnClass = (active: boolean) =>
  active
    ? 'border-glass-brass/65 bg-amber-200/16 text-glass-brass-text'
    : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10';
</script>

<template>
  <main class="min-h-screen bg-[#0c0e14] px-7 py-6 font-rubik text-zinc-100">
    <header class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <IconFoxMark class="size-6 text-glass-brass" />
          <h1 class="text-xl font-semibold tracking-tight text-white">
            Сцены OBS · <span class="text-glass-brass-soft">{{ activeSceneMeta.label }}</span>
          </h1>
        </div>
        <div class="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
          <span>
            OBS:
            <a :href="activeSceneMeta.route" target="_blank" class="rounded bg-white/8 px-1.5 py-0.5 font-mono-hud text-glass-brass-soft hover:underline">
              {{ activeSceneMeta.route }}
            </a>
          </span>
          <NuxtLink to="/overlays" class="text-zinc-300 hover:text-white hover:underline">Все оверлеи</NuxtLink>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- Сцены -->
        <div class="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in SCENES"
            :key="item.key"
            type="button"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(scene === item.key)"
            @click="selectScene(item.key)"
          >
            {{ item.label }}
          </button>
        </div>

        <!-- Сезонный слой -->
        <div class="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in SEASONS"
            :key="item.value"
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(season === item.value)"
            @click="season = item.value"
          >
            {{ item.label }}
          </button>
        </div>

        <!-- Интенсивность сезона -->
        <div v-if="season !== 'none'" class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(intensity === 'light')"
            @click="intensity = 'light'"
          >
            Лёгкая
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(intensity === 'full')"
            @click="intensity = 'full'"
          >
            Полная
          </button>
        </div>

        <!-- Режим музыки -->
        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(musicMode === 'full')"
            @click="musicMode = 'full'"
          >
            Музыка: full
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(musicMode === 'minimal')"
            @click="musicMode = 'minimal'"
          >
            Музыка: min
          </button>
        </div>

        <!-- Режим шапки (для Chatting) -->
        <div v-if="scene === 'chatting'" class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(headerMode === 'full')"
            @click="headerMode = 'full'"
          >
            Шапка: full
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(headerMode === 'minimal')"
            @click="headerMode = 'minimal'"
          >
            Шапка: min
          </button>
        </div>

        <!-- Таймер -->
        <button
          type="button"
          class="cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition"
          :class="btnClass(showTimer)"
          @click="showTimer = !showTimer"
        >
          {{ showTimer ? 'Таймер: вкл' : 'Таймер: выкл' }}
        </button>

        <!-- Задача (для Chatting и BRB) -->
        <button
          v-if="scene === 'chatting' || scene === 'brb'"
          type="button"
          class="cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition"
          :class="btnClass(showTask)"
          @click="showTask = !showTask"
        >
          {{ showTask ? 'Задача: вкл' : 'Задача: выкл' }}
        </button>

        <!-- Счётчик (для Chatting) -->
        <button
          v-if="scene === 'chatting'"
          type="button"
          class="cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition"
          :class="btnClass(showCounter)"
          @click="showCounter = !showCounter"
        >
          {{ showCounter ? 'Счётчик: вкл' : 'Счётчик: выкл' }}
        </button>

        <!-- Индикатор ожидания (!duel / !tower party) -->
        <div
          v-if="scene === 'starting' || scene === 'brb' || scene === 'chatting'"
          class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1"
        >
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(invitePreview === 'none')"
            @click="invitePreview = 'none'"
          >
            Чип: выкл
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(invitePreview === 'duel')"
            @click="invitePreview = 'duel'"
          >
            ⚔ Дуэль
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(invitePreview === 'tower-party')"
            @click="invitePreview = 'tower-party'"
          >
            🛡 Пати
          </button>
        </div>

        <!-- Заглушка камеры (для Chatting) -->
        <button
          v-if="scene === 'chatting'"
          type="button"
          class="cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition"
          :class="btnClass(showCamPlaceholder)"
          @click="showCamPlaceholder = !showCamPlaceholder"
        >
          {{ showCamPlaceholder ? 'Камера: заглушка' : 'Камера: прозрачно' }}
        </button>
      </div>
    </header>

    <div
      ref="box"
      class="preview-stage relative mt-4 w-full overflow-hidden rounded-2xl border border-amber-200/25 shadow-2xl"
      :style="{ aspectRatio: '16 / 9' }"
    >
      <div
        class="absolute top-0 left-0 origin-top-left"
        :style="{ width: '1920px', height: '1080px', transform: `scale(${scale})` }"
      >
        <SceneStarting
          v-if="scene === 'starting'"
          preview
          :music-mode="musicMode"
          :season-override="seasonOverride"
          :preview-messages="preview.messages"
          :preview-heroes="preview.heroes"
        />
        <SceneBrb
          v-else-if="scene === 'brb'"
          preview
          :music-mode="musicMode"
          :show-task="showTask"
          :season-override="seasonOverride"
          :preview-messages="preview.messages"
          :preview-heroes="preview.heroes"
        />
        <SceneChatting
          v-else-if="scene === 'chatting'"
          preview
          :header-mode="headerMode"
          :music-mode="musicMode"
          :show-task="showTask"
          :show-counter="showCounter"
          :show-cam-placeholder="showCamPlaceholder"
          :season-override="seasonOverride"
          :preview-messages="preview.messages"
          :preview-heroes="preview.heroes"
        />
        <SceneEnding
          v-else-if="scene === 'ending'"
          preview
          :music-mode="musicMode"
          :season-override="seasonOverride"
          :preview-heroes="preview.heroes"
          :preview-top-viewers="preview.topViewers"
        />
        <SceneSecrets
          v-else
          preview
          :music-mode="musicMode"
          :season-override="seasonOverride"
          :preview-messages="preview.messages"
          :preview-heroes="preview.heroes"
        />
        <PendingInviteChip
          v-if="scene === 'starting' || scene === 'brb' || scene === 'chatting'"
          placement="top-center"
        />
      </div>
    </div>
  </main>
</template>

<style scoped>
/* Checkerboard under the canvas so the transparent 16:9 camera cutout on Chatting is clearly visible */
.preview-stage {
  background-color: #1a1d24;
  background-image:
    linear-gradient(45deg, #252933 25%, transparent 25%),
    linear-gradient(-45deg, #252933 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #252933 75%),
    linear-gradient(-45deg, transparent 75%, #252933 75%);
  background-size: 28px 28px;
  background-position: 0 0, 0 14px, 14px -14px, -14px 0;
}
</style>
