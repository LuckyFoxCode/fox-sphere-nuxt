<script setup lang="ts">
// Privacy / Secrets OBS scene in Fox Glass style.
// Switch to this scene whenever opening .env files, passwords, API tokens, dashboards, or private chats.
import type { ChatMessagePayload } from '#shared/events';
import type { MusicMode } from '#shared/widgets';
import { formatSceneTimer, type ScenePreviewHero } from '~/utils/scenePreview';
import type { SceneSeasonOverride } from '~/components/scenes/SceneSeason.vue';

const props = withDefaults(
  defineProps<{
    musicMode?: MusicMode;
    preview?: boolean;
    seasonOverride?: SceneSeasonOverride | null;
    previewMessages?: ChatMessagePayload[];
    previewHeroes?: ScenePreviewHero[];
  }>(),
  { musicMode: 'full', preview: false },
);

const chat = useChatStore();
const bank = useBankStore();
const timer = useTimerStore();

const messages = computed(() => props.previewMessages ?? chat.messages);
const timerText = computed(() => formatSceneTimer(timer.secondsLeft));

const MASKED_KEYS = [
  { name: 'API_KEY', value: '••••••••••••••••' },
  { name: 'SECRET_TOKEN', value: '••••••••••••••••••••' },
  { name: 'DATABASE_URL', value: '••••••••••@••••••' },
] as const;
</script>

<template>
  <div class="relative size-full overflow-hidden font-rubik text-zinc-100">
    <SceneBackdrop mood="secrets" />
    <SceneSeason :preview="preview" :season-override="seasonOverride" />

    <!-- Header bar (aligned with Chatting and /overlay/scene top-4) -->
    <header class="relative z-20 flex min-h-11 items-center justify-between px-10 pt-4">
      <SceneBrand />

      <GlassFrame class="flex h-11 items-center gap-4 rounded-xl px-4">
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-rose-400" />
          <span class="text-xs font-semibold tracking-[0.14em] text-rose-200 uppercase">Screen hidden</span>
        </div>
        <template v-if="bank.total !== null">
          <span class="fox-divider h-4 w-px" />
          <div class="flex items-center gap-2">
            <IconLotteryWheel aria-hidden="true" class="size-4 text-[#e0b265]" />
            <span class="fox-mono text-sm font-bold text-glass-brass-text">
              {{ bank.total.toLocaleString('en-US') }}
            </span>
          </div>
        </template>
      </GlassFrame>
    </header>

    <main class="relative z-10 flex h-[760px] items-center justify-between px-10">
      <section class="flex w-[920px] flex-col">
        <div class="mb-5 flex items-center gap-3">
          <span class="flex size-8 items-center justify-center rounded-lg border border-rose-300/35 bg-rose-400/12 text-rose-200">
            <!-- Hand-drawn lock icon (no emoji) -->
            <svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </span>
          <span class="text-xs font-semibold tracking-[0.24em] text-rose-200/90 uppercase">
            Privacy Mode · Keys Hidden
          </span>
        </div>

        <h1 class="text-[84px] leading-[1.0] font-extrabold tracking-tight text-white">
          Keeping it<br />
          <span class="text-glass-brass-soft">secret.</span>
        </h1>

        <p class="mt-5 max-w-lg text-lg leading-relaxed text-zinc-300/85">
          Handling passwords, <code class="rounded bg-white/8 px-1.5 py-0.5 font-mono-hud text-base text-glass-brass-text">.env</code> files,
          or API tokens off-camera. Back to the screen in a moment.
        </p>

        <!-- Redacted terminal card -->
        <GlassFrame corners class="mt-8 flex max-w-lg flex-col gap-2 rounded-2xl px-5 py-4">
          <div class="mb-1 flex items-center justify-between border-b border-white/10 pb-2">
            <span class="font-mono-hud text-[11px] font-semibold tracking-[0.14em] text-zinc-400 uppercase">
              .env · redacted
            </span>
            <span class="rounded bg-rose-400/14 px-2 py-0.5 text-[10px] font-bold tracking-[0.12em] text-rose-200 uppercase">
              Protected
            </span>
          </div>
          <div
            v-for="item in MASKED_KEYS"
            :key="item.name"
            class="flex items-center justify-between gap-4 font-mono-hud text-sm"
          >
            <span class="text-glass-brass-soft">{{ item.name }}</span>
            <span class="tracking-widest text-zinc-500">{{ item.value }}</span>
          </div>
        </GlassFrame>

        <!-- Optional timer + music -->
        <div class="mt-7 flex flex-wrap items-center gap-4">
          <GlassFrame
            v-if="timer.timer"
            class="flex items-center gap-3 rounded-xl px-4 py-2.5"
            :class="{ 'opacity-80': timer.paused }"
          >
            <span class="fox-live-dot size-2 rounded-full bg-rose-300" />
            <span class="max-w-44 truncate text-xs font-medium text-zinc-400">
              {{ timer.timer.title || 'Back in' }}
            </span>
            <IconPause v-if="timer.paused" aria-hidden="true" class="size-3 text-zinc-400" />
            <span class="fox-mono text-lg font-bold text-white">{{ timerText }}</span>
          </GlassFrame>

          <MusicWidget :mode="musicMode" />
        </div>
      </section>

      <SceneChatPanel
        class="h-[620px] w-[440px]"
        :messages="messages"
        label="Chat stays live"
        hint="privacy mode"
      />
    </main>

    <!-- Bottom lane: live Phaser heroes in OBS, static portraits in /dev/scenes -->
    <div class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-full">
      <ScenePreviewHeroes v-if="preview && previewHeroes" :heroes="previewHeroes" />
      <HeroLane v-else-if="!preview" />
    </div>
  </div>
</template>
