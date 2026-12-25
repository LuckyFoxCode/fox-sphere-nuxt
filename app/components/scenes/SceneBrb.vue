<script setup lang="ts">
// Be Right Back OBS scene in Fox Glass style with live music, chat, timer, bank, seasonal layer, and live HeroLane.
import type { ChatMessagePayload } from '#shared/events';
import type { MusicMode } from '#shared/widgets';
import { formatSceneTimer, type ScenePreviewHero } from '~/utils/scenePreview';
import type { SceneSeasonOverride } from '~/components/scenes/SceneSeason.vue';

const props = withDefaults(
  defineProps<{
    musicMode?: MusicMode;
    showTask?: boolean;
    autoMinutes?: number | null;
    preview?: boolean;
    seasonOverride?: SceneSeasonOverride | null;
    previewMessages?: ChatMessagePayload[];
    previewHeroes?: ScenePreviewHero[];
  }>(),
  { musicMode: 'full', showTask: true, autoMinutes: null, preview: false },
);

const chat = useChatStore();
const bank = useBankStore();
const countdown = useSceneCountdown(() => props.autoMinutes);

const messages = computed(() => props.previewMessages ?? chat.messages);
const timerText = computed(() => formatSceneTimer(countdown.secondsLeft.value));

const BRB_COMMANDS = [
  { cmd: '!spin', hint: 'Spin the roulette' },
  { cmd: '!fish', hint: 'Cast a line' },
  { cmd: '!duel', hint: 'Challenge a viewer' },
  { cmd: '!shop', hint: 'Hero shop' },
] as const;
</script>

<template>
  <div class="relative size-full overflow-hidden font-rubik text-zinc-100">
    <SceneBackdrop mood="brb" />
    <SceneSeason :preview="preview" :season-override="seasonOverride" show-stars />

    <!-- Header bar (aligned with Chatting and /overlay/scene top-4; Focus clears alerts, bank/timer & chat) -->
    <header class="relative z-20 flex min-h-11 items-center justify-between gap-4 px-10 pt-4">
      <div class="flex min-w-0 items-center gap-3">
        <SceneBrand />
        <FocusTaskChip v-if="showTask" compact />
      </div>
      <MusicWidget :mode="musicMode" />
    </header>

    <main class="relative z-10 flex h-[760px] items-center justify-between px-10">
      <section class="flex w-[920px] flex-col">
        <div class="mb-5 flex items-center gap-3">
          <span class="flex size-7 items-center justify-center rounded-lg border border-sky-300/35 bg-sky-300/12 text-sky-200">
            <IconPause aria-hidden="true" class="size-3.5" />
          </span>
          <span class="text-xs font-semibold tracking-[0.24em] text-sky-200/90 uppercase">Short Break</span>
        </div>

        <h1 class="text-[86px] leading-[1.0] font-extrabold tracking-tight text-white">
          Be right<br />
          <span class="text-glass-brass-soft">back.</span>
        </h1>

        <p class="mt-5 max-w-lg text-lg text-zinc-300/85">
          Stepped away for a couple of minutes. Chat mini-games are still running:
        </p>

        <!-- Command chips -->
        <div class="mt-8 flex flex-wrap items-center gap-3">
          <GlassFrame
            v-for="item in BRB_COMMANDS"
            :key="item.cmd"
            surface="row"
            class="flex items-center gap-2.5 rounded-xl px-4 py-2.5"
          >
            <span class="rounded bg-amber-200/14 px-2 py-0.5 font-mono-hud text-sm font-bold text-glass-brass-text">
              {{ item.cmd }}
            </span>
            <span class="text-sm text-zinc-300">{{ item.hint }}</span>
          </GlassFrame>
        </div>

        <!-- Live bank & return timer -->
        <div class="mt-6 flex flex-wrap items-center gap-4">
          <GlassFrame v-if="bank.total !== null" class="flex items-center gap-3 rounded-xl px-4 py-2.5">
            <IconLotteryWheel aria-hidden="true" class="size-5 text-[#e0b265]" />
            <span class="text-xs font-medium text-zinc-400">Roulette bank</span>
            <span class="fox-mono text-lg font-bold text-glass-brass-text">
              {{ bank.total.toLocaleString('en-US') }}
            </span>
          </GlassFrame>

          <GlassFrame class="flex items-center gap-3 rounded-xl px-4 py-2.5" :class="{ 'opacity-80': countdown.paused.value }">
            <span class="fox-live-dot size-2 rounded-full bg-sky-300" />
            <template v-if="countdown.hasTimer.value">
              <span class="max-w-44 truncate text-xs font-medium text-zinc-400">
                {{ countdown.title.value || 'Back in' }}
              </span>
              <IconPause v-if="countdown.paused.value" aria-hidden="true" class="size-3 text-zinc-400" />
              <span class="fox-mono text-lg font-bold text-white">{{ timerText }}</span>
            </template>
            <span v-else class="text-xs font-semibold tracking-[0.12em] text-zinc-200 uppercase">
              Back shortly
            </span>
          </GlassFrame>

          <SceneFollowGoal class="w-64" />
        </div>
      </section>

      <SceneChatPanel
        class="h-[620px] w-[440px]"
        :messages="messages"
        label="Chat stays live"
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
