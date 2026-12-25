<script setup lang="ts">
// Превью сезонных тем в стиле Fox Glass: все 4 темы поверх точного макета сцены `/overlay/scene` (1920×1080).
// Позволяет проверить перекрытия с плеером музыки (full/minimal), шапкой, чатом и контраст на тёмном и светлом фоне.
// К серверу и сокету не подключается.
import type { ChatMessagePayload } from '#shared/events';
import type { ActiveSeason, SeasonId, SeasonIntensity } from '#shared/seasons';
import {
  DAY_PHASES,
  DAY_PHASE_META,
  WORLD_SEASONS,
  WORLD_SEASON_META,
  pureDayWeights,
  type DayPhase,
  type ResolvedWorld,
  type WorldSeason,
} from '#shared/world';

useHead({ title: 'Живой мир и события: превью Fox Glass' });

const worldSeasonChoices: { id: WorldSeason | 'off'; label: string }[] = [
  { id: 'off', label: 'Мир выкл' },
  ...WORLD_SEASONS.map((id) => ({ id, label: WORLD_SEASON_META[id].label })),
];

const phaseChoices: { id: DayPhase; label: string }[] = DAY_PHASES.map((id) => ({
  id,
  label: DAY_PHASE_META[id].label,
}));

const themes: { id: SeasonId | 'none'; label: string }[] = [
  { id: 'none', label: 'Без праздника' },
  { id: 'christmas', label: 'Рождество' },
  { id: 'affiliate', label: 'Affiliate' },
  { id: 'birthday', label: 'День рождения' },
  { id: 'valentine', label: 'Валентин' },
];

const intensities: { value: SeasonIntensity; label: string }[] = [
  { value: 'light', label: 'Лёгкая' },
  { value: 'full', label: 'Полная' },
];

type BackdropMode = 'dark' | 'bright' | 'grid';
const backdrops: { value: BackdropMode; label: string }[] = [
  { value: 'dark', label: 'Тёмная игра' },
  { value: 'bright', label: 'Светлая игра' },
  { value: 'grid', label: 'Прозрачный' },
];

const route = useRoute();
const initialTheme = themes.some((t) => t.id === route.query.season)
  ? (route.query.season as SeasonId | 'none')
  : 'none';

const worldSeason = ref<WorldSeason | 'off'>('winter');
const dayPhase = ref<DayPhase>('night');
const worldIntensity = ref<SeasonIntensity>('full');
const showStars = ref(false);

const theme = ref<SeasonId | 'none'>(initialTheme);
const intensity = ref<SeasonIntensity>('full');
const showWidgets = ref(true);
const musicMode = ref<'full' | 'minimal'>('full');
const backdrop = ref<BackdropMode>('dark');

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

const previewWorld = computed<ResolvedWorld | null>(() =>
  worldSeason.value === 'off'
    ? null
    : {
        season: worldSeason.value,
        intensity: worldIntensity.value,
        phase: dayPhase.value,
        weights: pureDayWeights(dayPhase.value),
      },
);

const activeHeaderLabel = computed(() => {
  const parts: string[] = [];
  if (worldSeason.value !== 'off') {
    parts.push(`${WORLD_SEASON_META[worldSeason.value].label} · ${DAY_PHASE_META[dayPhase.value].label}`);
  }
  if (theme.value !== 'none') {
    parts.push(themes.find((t) => t.id === theme.value)?.label ?? '');
  }
  return parts.length > 0 ? parts.join(' + ') : 'Без слоёв';
});

const previewSeason = computed<ActiveSeason | null>(() =>
  theme.value === 'none' ? null : { id: theme.value, intensity: intensity.value },
);
const previewBubblePadding = computed(() => {
  const s = previewSeason.value;
  if (!s) return null;
  if (s.id === 'christmas' && s.intensity === 'full') return 'pt-[22px]';
  if (s.id === 'birthday') return 'pt-3.5';
  return 'pt-2.5';
});

const sampleChatMessages: ChatMessagePayload[] = [
  {
    id: 'preview-regular',
    userId: '1',
    username: 'luckyfox_fan',
    displayName: 'LuckyFoxFan',
    color: '#7dd3fc',
    text: 'Всем привет! Снег на оверлее и уютная атмосфера выглядят супер',
    badges: [],
    emotes: {},
    timestamp: Date.now(),
    userLvl: 14,
    isMod: false,
    isFollower: true,
    isFounder: false,
    isSubscriber: true,
    isVip: false,
    isPermanentVip: false,
    isBroadcaster: false,
    isBot: false,
    isHighlight: false,
    isAction: false,
  },
  {
    id: 'preview-highlight',
    userId: '2',
    username: 'night_coder',
    displayName: 'NightCoder',
    color: '#f9a8d4',
    text: 'Выделенное сообщение: проверяем праздничную шапочку на Highlight!',
    badges: [],
    emotes: {},
    timestamp: Date.now(),
    userLvl: 28,
    isMod: false,
    isFollower: true,
    isFounder: false,
    isSubscriber: true,
    isVip: true,
    isPermanentVip: false,
    isBroadcaster: false,
    isBot: false,
    isHighlight: true,
    isAction: false,
  },
  {
    id: 'preview-announce',
    userId: '3',
    username: 'luckyfoxcode',
    displayName: 'LuckyFoxCode',
    color: '#fda4af',
    text: 'Праздничный стрим стартовал — пишите в чат, герои гуляют по снегу!',
    badges: [],
    emotes: {},
    timestamp: Date.now(),
    userLvl: 45,
    isMod: false,
    isFollower: true,
    isFounder: false,
    isSubscriber: true,
    isVip: false,
    isPermanentVip: false,
    isBroadcaster: true,
    isBot: false,
    isHighlight: false,
    isAction: false,
    isAnnouncement: true,
    announceColor: 'orange',
  },
];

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
            Живой мир и события · <span class="text-glass-brass-soft">{{ activeHeaderLabel }}</span>
          </h1>
        </div>
        <p class="text-xs text-zinc-400">
          Макет повторяет позиции <code class="rounded bg-white/8 px-1.5 py-0.5 text-zinc-300">/overlay/scene</code> (1920×1080).
          Включить на стриме: админка → События.
        </p>
      </div>

      <!-- Панель слоя «Живой мир» -->
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in worldSeasonChoices"
            :key="item.id"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(worldSeason === item.id)"
            @click="worldSeason = item.id"
          >
            {{ item.label }}
          </button>
        </div>

        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in phaseChoices"
            :key="item.id"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(worldSeason !== 'off' && dayPhase === item.id)"
            @click="dayPhase = item.id"
          >
            {{ item.label }}
          </button>
        </div>

        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in intensities"
            :key="`wi-${item.value}`"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(worldSeason !== 'off' && worldIntensity === item.value)"
            @click="worldIntensity = item.value"
          >
            Мир: {{ item.label }}
          </button>
        </div>

        <button
          class="cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition"
          :class="btnClass(showStars)"
          @click="showStars = !showStars"
        >
          {{ showStars ? 'Звёзды: вкл' : 'Звёзды: выкл' }}
        </button>
      </div>

      <!-- Панель праздников и макета -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- Темы -->
        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in themes"
            :key="item.id"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(theme === item.id)"
            @click="theme = item.id"
          >
            {{ item.label }}
          </button>
        </div>

        <!-- Интенсивность праздника -->
        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in intensities"
            :key="`si-${item.value}`"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(theme !== 'none' && intensity === item.value)"
            @click="intensity = item.value"
          >
            Праздник: {{ item.label }}
          </button>
        </div>

        <!-- Режим музыки -->
        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(musicMode === 'full')"
            @click="musicMode = 'full'"
          >
            Музыка: full
          </button>
          <button
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(musicMode === 'minimal')"
            @click="musicMode = 'minimal'"
          >
            Музыка: min
          </button>
        </div>

        <!-- Фон -->
        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in backdrops"
            :key="item.value"
            class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="btnClass(backdrop === item.value)"
            @click="backdrop = item.value"
          >
            {{ item.label }}
          </button>
        </div>

        <!-- Показать/скрыть макет виджетов -->
        <button
          class="cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition"
          :class="btnClass(showWidgets)"
          @click="showWidgets = !showWidgets"
        >
          {{ showWidgets ? 'Макет: вкл' : 'Макет: выкл' }}
        </button>
      </div>
    </header>

    <div
      ref="box"
      class="stage relative mt-4 w-full overflow-hidden rounded-2xl border border-amber-200/25 shadow-2xl"
      :class="`backdrop-${backdrop}`"
      :style="{ aspectRatio: '16 / 9' }"
    >
      <div
        class="absolute top-0 left-0 origin-top-left"
        :style="{ width: '1920px', height: '1080px', transform: `scale(${scale})` }"
      >
        <!-- Базовый слой «Живой мир» -->
        <WorldLayer
          :preview-world="previewWorld"
          :hide-tree="theme === 'christmas'"
          :show-stars="showStars"
        />

        <!-- Слой праздничных украшений поверх мира -->
        <template v-if="theme !== 'none'">
          <SeasonChristmas v-if="theme === 'christmas'" :key="`xmas-${intensity}`" :intensity="intensity" />
          <SeasonDate v-else-if="theme === 'affiliate'" :key="`aff-${intensity}`" id="affiliate" :intensity="intensity" />
          <SeasonDate v-else-if="theme === 'birthday'" :key="`bday-${intensity}`" id="birthday" :intensity="intensity" />
          <SeasonValentine v-else-if="theme === 'valentine'" :key="`val-${intensity}`" :intensity="intensity" />
        </template>

        <!-- Настоящий Phaser-холст полосы героев для превью 4-сезонной земли -->
        <HeroLane :world="previewWorld" />

        <!-- Точный макет виджетов Fox Glass из app/pages/overlay/scene.vue -->
        <template v-if="showWidgets">
          <!-- OverlayHeader full (top-4 right-5) -->
          <div class="pointer-events-none absolute top-4 right-5 flex items-center gap-7 opacity-80">
            <GlassFrame class="flex h-11 items-center gap-3 rounded-xl px-4 text-xs text-zinc-400">
              <span>Timer 04:12</span>
              <span class="fox-divider h-4 w-px" />
              <span>XP ×2</span>
              <span class="fox-divider h-4 w-px" />
              <span class="fox-mono font-semibold text-glass-brass-text">1,250</span>
              <span class="rounded bg-amber-200/14 px-1.5 py-0.5 font-mono-hud text-[11px] text-glass-brass-soft">!spin</span>
            </GlassFrame>
            <div class="relative flex items-center">
              <GlassFrame class="flex h-11 w-56 items-center rounded-xl pr-3.5 pl-10">
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                  <div class="fox-xp-bar h-full w-3/5 rounded-full" />
                </div>
              </GlassFrame>
              <div class="fox-medallion-ring absolute -left-5 flex size-14 items-center justify-center rounded-full text-sm font-bold text-glass-brass-text">
                12
              </div>
            </div>
          </div>

          <!-- FollowGoalWidget full (top-19 right-5 w-60) -->
          <div class="pointer-events-none absolute top-19 right-5 opacity-75">
            <GlassFrame class="flex w-60 flex-col gap-1.5 rounded-xl px-3.5 py-2.5">
              <div class="flex items-center justify-between text-[11px] text-zinc-400">
                <span class="uppercase">Followers</span>
                <span class="fox-mono text-glass-brass-soft">68%</span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                <div class="fox-xp-bar h-full w-[68%] rounded-full" />
              </div>
            </GlassFrame>
          </div>

          <!-- MusicWidget (top-4 left-5) -->
          <div class="pointer-events-none absolute top-4 left-5 opacity-85">
            <GlassFrame
              v-if="musicMode === 'full'"
              class="flex h-16 w-92 items-center gap-3 rounded-xl p-2"
            >
              <div class="flex size-12 shrink-0 items-center justify-center rounded-lg bg-white/8 text-zinc-400">
                <IconNote class="size-5" />
              </div>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-semibold text-white">MusicWidget (full)</div>
                <div class="text-[11px] text-zinc-400">Artist · Playlist</div>
              </div>
            </GlassFrame>
            <GlassFrame
              v-else
              class="flex h-9.5 w-72 items-center gap-2 rounded-xl pr-3 pl-2"
            >
              <div class="flex size-6 shrink-0 items-center justify-center rounded-md bg-white/8 text-zinc-400">
                <IconNote class="size-3.5" />
              </div>
              <span class="truncate text-[13px] font-semibold text-white">MusicWidget (minimal)</span>
            </GlassFrame>
          </div>

          <!-- ChatWidget (bottom-44 left-5 w-[420px], реальные карточки: обычная, Highlight, Announcement) -->
          <div class="pointer-events-none absolute bottom-44 left-5 flex h-[725px] w-[420px] flex-col justify-end rounded-2xl border border-dashed border-amber-200/18">
            <div class="px-3 pt-2 text-[10px] tracking-[0.14em] text-zinc-500 uppercase">Chat max top (y=179px)</div>
            <ul class="mt-auto flex flex-col gap-2.5 p-2">
              <ChatMessageItem
                v-for="msg in sampleChatMessages"
                :key="msg.id"
                :message="msg"
                :season="previewSeason"
              />
            </ul>
          </div>

          <!-- AlertWidget (bottom-48 left-1/2 -translate-x-1/2) -->
          <div class="pointer-events-none absolute bottom-48 left-1/2 -translate-x-1/2 opacity-65">
            <GlassFrame surface="strong" class="flex h-[88px] w-[440px] items-center justify-center rounded-2xl text-xs font-medium tracking-wider text-zinc-400 uppercase">
              AlertWidget zone
            </GlassFrame>
          </div>

          <!-- Превью облачка героя над нижней полосой -->
          <div class="pointer-events-none absolute bottom-24 left-[680px] flex flex-col items-center font-rubik">
            <div
              class="preview-hero-bubble relative mb-2.5 w-max max-w-60 rounded-xl px-3 py-1.5 text-center text-[14px] leading-snug font-medium text-[#f3f4f8]"
              :class="[previewSeason && `preview-hero-bubble--${previewSeason.id}`, previewBubblePadding]"
            >
              <SeasonAccentCap
                v-if="previewSeason"
                :season="previewSeason.id"
                :intensity="previewSeason.intensity"
                variant="bubble"
              />
              Уютный зимний стрим!
              <span aria-hidden="true" class="preview-hero-bubble-tail" />
            </div>
            <div class="rounded-lg border border-amber-200/35 bg-[#12151f]/95 px-2.5 py-1 text-center leading-none shadow-lg">
              <div class="text-[15px] font-semibold text-sky-300">LuckyFoxFan</div>
              <div class="text-[11px] font-semibold tracking-[0.06em] text-glass-brass-soft uppercase">Fox Guard</div>
            </div>
          </div>

          <!-- HeroLane guide -->
          <div class="pointer-events-none absolute bottom-0 left-0 flex h-20 w-full items-center justify-center border-t border-dashed border-amber-200/18 text-[11px] tracking-[0.2em] text-zinc-500 uppercase">
            HeroLane
          </div>
        </template>
      </div>
    </div>
  </main>
</template>

<style scoped>
.backdrop-dark {
  background:
    radial-gradient(circle at 18% 12%, #29364a, transparent 46%),
    radial-gradient(circle at 82% 78%, #32243c, transparent 52%),
    #121620;
}
.backdrop-bright {
  background:
    radial-gradient(circle at 22% 18%, #dce7f2, transparent 52%),
    radial-gradient(circle at 80% 72%, #c9b89c, transparent 55%),
    #9ab0c4;
}
.backdrop-grid {
  background-color: #1a1d24;
  background-image:
    linear-gradient(45deg, #252933 25%, transparent 25%),
    linear-gradient(-45deg, #252933 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #252933 75%),
    linear-gradient(-45deg, transparent 75%, #252933 75%);
  background-size: 28px 28px;
  background-position: 0 0, 0 14px, 14px -14px, -14px 0;
}

.preview-hero-bubble {
  background: linear-gradient(180deg, rgba(24, 27, 38, 0.95) 0%, rgba(13, 15, 22, 0.96) 100%);
  border: 1px solid rgba(235, 204, 148, 0.34);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 rgba(255, 246, 228, 0.14),
    0 8px 20px rgba(0, 0, 0, 0.48);
}
.preview-hero-bubble--christmas {
  border-color: rgba(214, 232, 248, 0.46);
}
.preview-hero-bubble--valentine {
  border-color: rgba(232, 121, 168, 0.46);
}
.preview-hero-bubble--affiliate,
.preview-hero-bubble--birthday {
  border-color: rgba(235, 204, 148, 0.5);
}
.preview-hero-bubble-tail {
  position: absolute;
  bottom: -5px;
  left: 50%;
  width: 9px;
  height: 9px;
  background: rgba(13, 15, 22, 0.96);
  border-right: 1px solid rgba(235, 204, 148, 0.34);
  border-bottom: 1px solid rgba(235, 204, 148, 0.34);
  transform: translateX(-50%) rotate(45deg);
}
</style>
