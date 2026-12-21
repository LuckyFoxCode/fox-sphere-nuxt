<script setup lang="ts">
// Stream Ending OBS scene in Fox Glass style with real recap tiles (stream level, bank, follow goal),
// top-3 viewers by level from /api/public/viewers (respecting hideProfile), outro music, and resting heroes.
import { computeFollowGoalPercent } from '#shared/followers';
import type { PublicViewer, PublicViewers } from '#shared/viewerSite';
import type { MusicMode } from '#shared/widgets';
import { getRankConfigByLevel, MAX_ICON_TIER, RANK_BADGES } from '~/utils/chat/ranks';
import type { ScenePreviewHero } from '~/utils/scenePreview';
import type { SceneSeasonOverride } from '~/components/scenes/SceneSeason.vue';

const props = withDefaults(
  defineProps<{
    musicMode?: MusicMode;
    preview?: boolean;
    seasonOverride?: SceneSeasonOverride | null;
    previewHeroes?: ScenePreviewHero[];
    previewTopViewers?: PublicViewer[];
  }>(),
  { musicMode: 'minimal', preview: false },
);

const stream = useStreamStore();
const bank = useBankStore();
const followGoal = useFollowGoalStore();

const fetchedTop = ref<PublicViewer[]>([]);

const loadTopViewers = async () => {
  if (props.preview) return;
  try {
    const data = await $fetch<PublicViewers>('/api/public/viewers');
    fetchedTop.value = data.viewers
      .filter((viewer) => !viewer.isBot && !viewer.isStreamer)
      .sort((a, b) => (b.lvl !== a.lvl ? b.lvl - a.lvl : b.xp - a.xp))
      .slice(0, 3);
  } catch {
    // Keep empty if API is unavailable; recap tiles still render cleanly.
  }
};

onMounted(() => {
  void loadTopViewers();
});

const topViewers = computed(() => (props.preview ? (props.previewTopViewers ?? []) : fetchedTop.value));
const goal = computed(() => followGoal.goal);
const goalPercent = computed(() => (goal.value ? computeFollowGoalPercent(goal.value) : 0));

const getMedal = (level: number) => {
  const rank = getRankConfigByLevel(level);
  return RANK_BADGES[Math.min(rank.tier, MAX_ICON_TIER)];
};

const getRankTitle = (level: number) => getRankConfigByLevel(level).rankTitle;

const placeTone = (index: number) => {
  if (index === 0) return 'bg-glass-brass-soft text-zinc-950';
  if (index === 1) return 'bg-zinc-300 text-zinc-950';
  return 'bg-amber-600/90 text-amber-50';
};
</script>

<template>
  <div class="relative size-full overflow-hidden font-rubik text-zinc-100">
    <SceneBackdrop mood="ending" />
    <SceneSeason :preview="preview" :season-override="seasonOverride" />

    <!-- Header bar (aligned with Chatting and /overlay/scene top-4) -->
    <header class="relative z-20 flex min-h-11 items-center justify-between px-10 pt-4">
      <SceneBrand subtitle="" />

      <GlassFrame class="flex h-11 items-center gap-3 rounded-xl px-4 text-xs text-zinc-300">
        <span>Commands, heroes &amp; profiles</span>
        <span class="fox-divider h-3.5 w-px" />
        <span class="font-mono-hud font-semibold text-glass-brass-soft">twitch.tv/luckyfoxcode</span>
      </GlassFrame>
    </header>

    <main class="relative z-10 flex h-[740px] flex-col items-center justify-center px-12 text-center">
      <div class="mb-4 flex items-center gap-3">
        <span class="h-px w-10 bg-amber-200/45" />
        <span class="text-xs font-semibold tracking-[0.26em] text-glass-brass-soft uppercase">
          Stream Finished
        </span>
        <span class="h-px w-10 bg-amber-200/45" />
      </div>

      <h1 class="text-[80px] leading-[1.0] font-extrabold tracking-tight text-white">
        Thanks for <span class="text-glass-brass-soft">watching.</span>
      </h1>
      <p class="mt-4 max-w-xl text-lg text-zinc-300/85">
        Thank you for chatting, playing, and raiding tonight. See you on the next stream!
      </p>

      <!-- Real recap stat tiles -->
      <div class="mt-9 flex flex-wrap items-center justify-center gap-4">
        <GlassFrame v-if="stream.state" class="flex min-w-52 flex-col items-center rounded-2xl px-6 py-4">
          <span class="fox-mono text-3xl font-bold text-glass-brass-text">Lv {{ stream.state.lvl }}</span>
          <span class="mt-1 text-xs font-medium tracking-wider text-zinc-400 uppercase">Stream level</span>
        </GlassFrame>

        <GlassFrame v-if="bank.total !== null" class="flex min-w-52 flex-col items-center rounded-2xl px-6 py-4">
          <span class="fox-mono text-3xl font-bold text-glass-brass-text">
            {{ bank.total.toLocaleString('en-US') }}
          </span>
          <span class="mt-1 text-xs font-medium tracking-wider text-zinc-400 uppercase">Roulette bank</span>
        </GlassFrame>

        <GlassFrame v-if="goal" class="flex min-w-60 flex-col items-center rounded-2xl px-6 py-4" :highlight="goal.achieved">
          <span class="fox-mono text-3xl font-bold text-glass-brass-text">
            {{ goal.currentAmount.toLocaleString('en-US') }}
            <span class="text-lg font-medium text-zinc-400">/ {{ goal.targetAmount.toLocaleString('en-US') }}</span>
          </span>
          <span class="mt-1 text-xs font-medium tracking-wider text-zinc-400 uppercase">
            {{ goal.description || 'Follow goal' }} · {{ goalPercent }}%
          </span>
        </GlassFrame>
      </div>

      <!-- Top-3 viewers by level (real public API, excluding hidden viewers and bots) -->
      <div v-if="topViewers.length > 0" class="mt-8 grid w-full max-w-4xl grid-cols-3 gap-4 *:h-full">
        <GlassFrame
          v-for="(viewer, index) in topViewers"
          :key="viewer.username"
          corners
          class="flex items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left"
        >
          <div class="relative flex size-14 shrink-0 items-center justify-center rounded-xl bg-zinc-950/65 ring-1 ring-amber-200/20">
            <component :is="getMedal(viewer.lvl)" class="size-10" />
            <span
              class="fox-mono absolute -top-2 -left-2 flex size-6 items-center justify-center rounded-full text-xs font-bold shadow"
              :class="placeTone(index)"
            >
              {{ index + 1 }}
            </span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-base font-bold text-white">{{ viewer.username }}</div>
            <div class="text-[10.5px] font-semibold tracking-[0.14em] text-zinc-400 uppercase">
              {{ getRankTitle(viewer.lvl) }}
            </div>
            <div class="fox-mono mt-1 flex items-center gap-2 text-xs font-bold text-glass-brass-soft">
              <span>Lv {{ viewer.lvl }}</span>
              <span class="text-zinc-500">·</span>
              <span class="text-zinc-300">{{ viewer.xp.toLocaleString('en-US') }} XP</span>
            </div>
          </div>
        </GlassFrame>
      </div>

      <!-- Outro track -->
      <div class="mt-8 flex items-center justify-center">
        <MusicWidget :mode="musicMode" />
      </div>
    </main>

    <!-- Bottom lane: live Phaser heroes in OBS, static portraits in /dev/scenes -->
    <div class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-full opacity-80">
      <ScenePreviewHeroes v-if="preview && previewHeroes" :heroes="previewHeroes" :offset-x="600" dimmed />
      <HeroLane v-else-if="!preview" />
    </div>

    <SceneGameLayer v-if="!preview" alerts-only />
  </div>
</template>
