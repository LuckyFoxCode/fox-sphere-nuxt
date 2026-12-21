<script setup lang="ts">
// Starting Soon OBS scene in Fox Glass style with live music, chat, timer, bank, seasonal layer, and live HeroLane.
import type { ChatMessagePayload } from '#shared/events';
import type { MusicMode } from '#shared/widgets';
import { SCENE_TIMER_DOT, formatSceneTimer, type ScenePreviewHero } from '~/utils/scenePreview';
import type { SceneSeasonOverride } from '~/components/scenes/SceneSeason.vue';

const props = withDefaults(
  defineProps<{
    musicMode?: MusicMode;
    autoMinutes?: number | null;
    preview?: boolean;
    seasonOverride?: SceneSeasonOverride | null;
    previewMessages?: ChatMessagePayload[];
    previewHeroes?: ScenePreviewHero[];
  }>(),
  { musicMode: 'full', autoMinutes: null, preview: false },
);

const chat = useChatStore();
const bank = useBankStore();
const stream = useStreamStore();
const countdown = useSceneCountdown(() => props.autoMinutes);

const messages = computed(() => props.previewMessages ?? chat.messages);
const timerText = computed(() => formatSceneTimer(countdown.secondsLeft.value));
</script>

<template>
  <div class="relative size-full overflow-hidden font-rubik text-zinc-100">
    <SceneBackdrop mood="starting" />
    <SceneSeason :preview="preview" :season-override="seasonOverride" />

    <!-- Header bar (aligned with Chatting and /overlay/scene top-4) -->
    <header class="relative z-20 flex min-h-11 items-center justify-between px-10 pt-4">
      <SceneBrand />

      <GlassFrame class="flex h-11 items-center gap-4 rounded-xl px-4">
        <div class="flex items-center gap-2">
          <span class="fox-live-dot size-2 rounded-full bg-glass-brass-soft" />
          <span class="text-xs font-semibold tracking-[0.14em] text-zinc-200 uppercase">Starting soon</span>
        </div>
        <template v-if="bank.total !== null">
          <span class="fox-divider h-4 w-px" />
          <div class="flex items-center gap-2">
            <IconLotteryWheel aria-hidden="true" class="size-4 text-[#e0b265]" />
            <span class="fox-mono text-sm font-bold text-glass-brass-text">
              {{ bank.total.toLocaleString('en-US') }}
            </span>
            <span class="rounded bg-amber-200/14 px-1.5 py-0.5 font-mono-hud text-[11px] font-semibold text-glass-brass-soft">
              !spin
            </span>
          </div>
        </template>
      </GlassFrame>
    </header>

    <!-- Asymmetric main layout: hero title/timer left, live chat right -->
    <main class="relative z-10 flex h-[760px] items-center justify-between px-10">
      <section class="flex max-w-[920px] flex-col">
        <div class="mb-5 flex items-center gap-3">
          <span class="h-px w-10 bg-amber-200/50" />
          <span class="text-xs font-semibold tracking-[0.26em] text-glass-brass-soft uppercase">
            Live Coding · Games
          </span>
        </div>

        <h1 class="text-[92px] leading-[0.98] font-extrabold tracking-tight text-white">
          Starting<br />
          <span class="text-glass-brass-soft">soon.</span>
        </h1>

        <p class="mt-6 max-w-lg text-lg leading-relaxed text-zinc-300/85">
          Grab a warm drink, pick your hero in chat, and try
          <span class="rounded bg-amber-200/14 px-1.5 py-0.5 font-mono-hud text-base font-semibold text-glass-brass-text">
            !spin
          </span>
          while we warm up.
        </p>

        <!-- Countdown + Fox Radio player -->
        <div class="mt-9 flex flex-wrap items-center gap-5">
          <GlassFrame
            v-if="countdown.hasTimer.value"
            corners
            class="flex items-center gap-4 rounded-2xl px-6 py-4"
            :class="{ 'opacity-80': countdown.paused.value }"
          >
            <span class="fox-mono text-5xl leading-none font-bold tracking-tight text-white">
              {{ timerText }}
            </span>
            <div class="flex flex-col border-l border-amber-200/20 pl-4 leading-tight">
              <div class="flex items-center gap-1.5">
                <span
                  class="size-1.5 rounded-full"
                  :class="countdown.color.value ? SCENE_TIMER_DOT[countdown.color.value] : 'bg-glass-brass-soft'"
                />
                <IconPause v-if="countdown.paused.value" aria-hidden="true" class="size-3 text-zinc-400" />
                <span class="max-w-44 truncate text-xs font-semibold tracking-[0.14em] text-glass-brass-soft uppercase">
                  {{ countdown.title.value || 'Starting in' }}
                </span>
              </div>
              <span class="mt-1 text-xs text-zinc-400">
                {{ countdown.paused.value ? 'timer paused' : countdown.isBotTimer.value ? 'stream timer' : 'auto countdown' }}
              </span>
            </div>
          </GlassFrame>

          <GlassFrame
            v-else
            corners
            class="flex items-center gap-4 rounded-2xl px-6 py-4"
          >
            <span class="fox-live-dot size-2.5 rounded-full bg-glass-brass" />
            <div class="flex flex-col leading-tight">
              <span class="text-sm font-semibold tracking-[0.14em] text-glass-brass-text uppercase">
                Going live shortly
              </span>
              <span class="mt-1 text-xs text-zinc-400">
                <template v-if="stream.state">Stream Lv {{ stream.state.lvl }} · Fox Sphere</template>
                <template v-else>Preparing the scene</template>
              </span>
            </div>
          </GlassFrame>

          <MusicWidget :mode="musicMode" />
        </div>

        <div class="mt-4">
          <SceneFollowGoal class="w-72" />
        </div>
      </section>

      <SceneChatPanel
        class="h-[620px] w-[440px]"
        :messages="messages"
        label="Live Chat"
        hint="warming up"
      />
    </main>

    <!-- Bottom lane: live Phaser heroes in OBS, static portraits in /dev/scenes -->
    <div class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-full">
      <ScenePreviewHeroes v-if="preview && previewHeroes" :heroes="previewHeroes" />
      <HeroLane v-else-if="!preview" />
    </div>

    <SceneGameLayer v-if="!preview" />
  </div>
</template>
