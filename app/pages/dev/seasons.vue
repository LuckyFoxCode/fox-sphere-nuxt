<script setup lang="ts">
// Превью сезонных тем в стиле Fox Glass: все 4 темы поверх точного макета сцены `/overlay/scene` (1920×1080).
// Позволяет проверить перекрытия с плеером музыки (full/minimal), шапкой, чатом и контраст на тёмном и светлом фоне.
// К серверу и сокету не подключается.
import type { SeasonId, SeasonIntensity } from '#shared/seasons';

useHead({ title: 'События: превью Fox Glass' });

const themes: { id: SeasonId; label: string }[] = [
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
const initialTheme = themes.some((t) => t.id === route.query.season) ? (route.query.season as SeasonId) : 'christmas';

const theme = ref<SeasonId>(initialTheme);
const intensity = ref<SeasonIntensity>('full');
const decor = ref(true);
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

const activeThemeLabel = computed(() => themes.find((t) => t.id === theme.value)?.label ?? '');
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
            Сезонные темы · <span class="text-glass-brass-soft">{{ activeThemeLabel }}</span>
          </h1>
        </div>
        <p class="text-xs text-zinc-400">
          Макет повторяет позиции <code class="rounded bg-white/8 px-1.5 py-0.5 text-zinc-300">/overlay/scene</code> (1920×1080).
          Включить на стриме: админка → События.
        </p>
      </div>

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

        <!-- Интенсивность -->
        <div class="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            v-for="item in intensities"
            :key="item.value"
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(decor && intensity === item.value)"
            @click="((intensity = item.value), (decor = true))"
          >
            {{ item.label }}
          </button>
          <button
            class="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="btnClass(!decor)"
            @click="decor = false"
          >
            Без украшений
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
        <!-- Слой сезонных украшений (как в scene.vue, самым нижним слоем) -->
        <template v-if="decor">
          <SeasonChristmas v-if="theme === 'christmas'" :key="`xmas-${intensity}`" :intensity="intensity" />
          <SeasonDate v-else-if="theme === 'affiliate'" :key="`aff-${intensity}`" id="affiliate" :intensity="intensity" />
          <SeasonDate v-else-if="theme === 'birthday'" :key="`bday-${intensity}`" id="birthday" :intensity="intensity" />
          <SeasonValentine v-else-if="theme === 'valentine'" :key="`val-${intensity}`" :intensity="intensity" />
        </template>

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

          <!-- ChatWidget (bottom-44 left-5 w-[420px], макс. высота h-181.25 = 725px) -->
          <div class="pointer-events-none absolute bottom-44 left-5 flex h-[725px] w-[420px] flex-col justify-end rounded-2xl border border-dashed border-amber-200/18 opacity-70">
            <div class="px-3 pt-2 text-[10px] tracking-[0.14em] text-zinc-500 uppercase">Chat max top (y=179px)</div>
            <div class="mt-auto flex flex-col gap-2.5 p-3">
              <div v-for="i in 3" :key="i" class="fox-glass-row rounded-xl px-3 py-2.5 text-xs text-zinc-400">
                Chat message placeholder {{ i }}
              </div>
            </div>
          </div>

          <!-- AlertWidget (bottom-48 left-1/2 -translate-x-1/2) -->
          <div class="pointer-events-none absolute bottom-48 left-1/2 -translate-x-1/2 opacity-65">
            <GlassFrame surface="strong" class="flex h-[88px] w-[440px] items-center justify-center rounded-2xl text-xs font-medium tracking-wider text-zinc-400 uppercase">
              AlertWidget zone
            </GlassFrame>
          </div>

          <!-- HeroLane guide -->
          <div class="pointer-events-none absolute bottom-0 left-0 flex h-20 w-full items-center justify-center border-t border-dashed border-amber-200/18 bg-black/20 text-[11px] tracking-[0.2em] text-zinc-500 uppercase">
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
</style>
