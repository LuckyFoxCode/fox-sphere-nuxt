<script setup lang="ts">
// Shared Fox Glass backdrop for full-screen OBS scenes (Starting, BRB, Chatting, Ending, Secrets).
// Ambient glow pools + faint brass dot mesh + soft vignette — opaque surfaces, no backdrop-filter.
// On `chatting`, an optional rounded 16:9 cutout keeps the webcam slot truly transparent for OBS.
import { buildCameraHoleMask, type SceneCameraHole } from '~/utils/scenePreview';

export type SceneMood = 'starting' | 'brb' | 'chatting' | 'ending' | 'secrets';
export type { SceneCameraHole };

const props = withDefaults(
  defineProps<{
    mood?: SceneMood;
    cameraHole?: SceneCameraHole;
  }>(),
  { mood: 'starting' },
);

const ORB_COLORS: Record<SceneMood, [string, string]> = {
  starting: ['bg-[#e5a84e]/14', 'bg-[#f97316]/12'],
  brb: ['bg-[#38bdf8]/12', 'bg-[#d9a452]/10'],
  chatting: ['bg-[#e5a84e]/11', 'bg-[#6366f1]/11'],
  ending: ['bg-[#a855f7]/14', 'bg-[#f59e0b]/13'],
  secrets: ['bg-[#e15b76]/12', 'bg-[#64748b]/14'],
};

const orbs = computed(() => ORB_COLORS[props.mood]);
const holeMaskStyle = computed(() => buildCameraHoleMask(props.cameraHole));
</script>

<template>
  <div
    class="pointer-events-none absolute inset-0 overflow-hidden bg-[#0b0d14]"
    :style="holeMaskStyle"
    aria-hidden="true"
  >
    <!-- Soft mood-tinted ambient light pools -->
    <div
      class="scene-orb absolute -top-40 -left-24 size-[780px] rounded-full blur-[120px]"
      :class="orbs[0]"
    />
    <div
      class="scene-orb-slow absolute right-[-160px] bottom-[-220px] size-[860px] rounded-full blur-[130px]"
      :class="orbs[1]"
    />

    <!-- Delicate geometric brass dot mesh -->
    <div class="scene-dots absolute inset-0 opacity-35" />

    <!-- Subtle framing vignette -->
    <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(5,7,11,0.74)_100%)]" />
  </div>
</template>

<style scoped>
.scene-dots {
  background-image: radial-gradient(rgba(235, 204, 148, 0.22) 1px, transparent 1px);
  background-size: 36px 36px;
}
.scene-orb {
  animation: orb-drift 16s ease-in-out infinite alternate;
}
.scene-orb-slow {
  animation: orb-drift 22s ease-in-out infinite alternate-reverse;
}
@keyframes orb-drift {
  from {
    transform: translate3d(0, 0, 0) scale(1);
  }
  to {
    transform: translate3d(38px, 24px, 0) scale(1.06);
  }
}
@media (prefers-reduced-motion: reduce) {
  .scene-orb,
  .scene-orb-slow {
    animation: none;
  }
}
</style>
