<script setup lang="ts">
// Just Chatting OBS scene in Fox Glass style with a truly transparent 16:9 camera cutout.
// Place your webcam capture source BELOW this Browser Source in OBS.
import type { ChatMessagePayload } from '#shared/events';
import type { ReactionSettings } from '#shared/reactions';
import type { HeaderMode, MusicMode } from '#shared/widgets';
import type { ScenePreviewHero } from '~/utils/scenePreview';
import type { SceneSeasonOverride } from '~/components/scenes/SceneSeason.vue';

const props = withDefaults(
  defineProps<{
    headerMode?: HeaderMode;
    musicMode?: MusicMode;
    showTask?: boolean;
    showCounter?: boolean;
    showReactions?: boolean;
    reactionSettings?: ReactionSettings;
    preview?: boolean;
    showCamPlaceholder?: boolean;
    seasonOverride?: SceneSeasonOverride | null;
    previewMessages?: ChatMessagePayload[];
    previewHeroes?: ScenePreviewHero[];
  }>(),
  {
    headerMode: 'full',
    musicMode: 'full',
    showTask: true,
    showCounter: true,
    showReactions: true,
    preview: false,
    showCamPlaceholder: false,
  },
);

const CAMERA_HOLE = { x: 40, y: 108, width: 1328, height: 747, radius: 16 } as const;

const chat = useChatStore();
const messages = computed(() => props.previewMessages ?? chat.messages);
</script>

<template>
  <div class="relative size-full overflow-hidden font-rubik text-zinc-100">
    <!-- Backdrop and seasonal decor cut out the exact same transparent 16:9 webcam slot -->
    <SceneBackdrop mood="chatting" :camera-hole="CAMERA_HOLE" />
    <SceneSeason :preview="preview" :season-override="seasonOverride" :camera-hole="CAMERA_HOLE" hide-plaque show-stars />

    <!-- Top-left brand + mode + optional Focus checklist (clear of camera, alerts, chat & heroes) -->
    <header class="absolute top-4 left-10 z-20 flex items-center gap-3">
      <GlassFrame class="flex h-11 items-center gap-3 rounded-xl px-3.5">
        <div class="flex items-center gap-2">
          <IconFoxMark aria-hidden="true" class="size-5 text-glass-brass-soft" />
          <span class="text-xs font-bold tracking-[0.16em] text-glass-brass-text uppercase">Fox Sphere</span>
        </div>
        <span class="fox-divider h-4 w-px" />
        <div class="flex items-center gap-2">
          <span class="fox-live-dot size-2 rounded-full bg-rose-400" />
          <span class="text-xs font-semibold tracking-[0.14em] text-zinc-200 uppercase">Just Chatting</span>
        </div>
      </GlassFrame>
      <FocusTaskChip v-if="showTask" compact />
    </header>

    <!-- Live OverlayHeader top-right (bank, XP, level, timer, boost, boss countdown) -->
    <OverlayHeader
      :mode="headerMode"
      :show-header="true"
      :show-timer="true"
      :show-raid-boss="true"
    />

    <!-- Camera 16:9 frame (transparent inside for OBS; optional placeholder in /dev/scenes) -->
    <div
      class="camera-frame pointer-events-none absolute z-10 overflow-hidden rounded-2xl"
      :style="{
        left: `${CAMERA_HOLE.x}px`,
        top: `${CAMERA_HOLE.y}px`,
        width: `${CAMERA_HOLE.width}px`,
        height: `${CAMERA_HOLE.height}px`,
      }"
    >
      <span aria-hidden="true" class="fox-corners" />
      <div
        v-if="showCamPlaceholder"
        class="flex size-full flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_50%_40%,rgba(240,199,117,0.14),transparent_62%),linear-gradient(145deg,#171a24_0%,#0f1118_100%)] text-center"
      >
        <span class="rounded-full border border-amber-200/30 bg-black/45 px-4 py-1 text-xs font-semibold tracking-[0.2em] text-glass-brass-soft uppercase">
          Camera 16:9 Slot (Transparent in OBS)
        </span>
        <span class="text-sm text-zinc-400">Place your webcam source below this browser source</span>
      </div>
    </div>

    <!-- Compact bar right beneath the camera: Fox Radio + Follow Goal + Focus Task (clears walking heroes below) -->
    <div
      class="absolute z-10 flex items-center gap-3"
      :style="{
        left: `${CAMERA_HOLE.x}px`,
        top: `${CAMERA_HOLE.y + CAMERA_HOLE.height + 16}px`,
      }"
    >
      <MusicWidget :mode="musicMode" />
      <SceneFollowGoal />
      <StreamCounterChip v-if="showCounter" />
    </div>

    <!-- Live chat docked right, aligned pixel-for-pixel with the camera frame (clears heroes & Christmas tree) -->
    <SceneChatPanel
      class="absolute top-[108px] right-10 bottom-[225px] z-10 w-[472px]"
      :messages="messages"
      label="Live Chat"
    />

    <!-- Bottom lane: live walking Phaser heroes in OBS, static portraits in /dev/scenes -->
    <div class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-full">
      <ScenePreviewHeroes v-if="preview && previewHeroes" :heroes="previewHeroes" />
      <HeroLane v-else-if="!preview" />
    </div>

    <SceneGameLayer v-if="!preview" />

    <ChatReactionsLayer
      v-if="!preview && showReactions"
      zone="chatting"
      :sound-enabled="reactionSettings?.soundEnabled ?? true"
      :sound-volume="reactionSettings?.soundVolume ?? 50"
    />
  </div>
</template>

<style scoped>
.camera-frame {
  border: 1.5px solid rgba(235, 204, 148, 0.44);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.72),
    inset 0 0 0 1px rgba(255, 246, 228, 0.08),
    0 24px 60px rgba(0, 0, 0, 0.58);
}
</style>
