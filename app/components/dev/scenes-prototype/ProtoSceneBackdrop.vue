<script setup lang="ts">
// Shared Fox Glass scene background for throwaway Starting / BRB / Ending prototypes.
// Subtle animated warm ambient glow + faint dot grid — lightweight and clean in OBS CEF.
defineProps<{
  mood?: 'starting' | 'brb' | 'ending';
}>();
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden bg-[#0b0d14]">
    <!-- Atmospheric radial glow pools shifted subtly by scene mood -->
    <div
      class="scene-orb absolute -top-40 -left-24 size-[780px] rounded-full blur-[120px]"
      :class="
        mood === 'brb'
          ? 'bg-[#38bdf8]/12'
          : mood === 'ending'
            ? 'bg-[#a855f7]/14'
            : 'bg-[#e5a84e]/14'
      "
    />
    <div
      class="scene-orb-slow absolute right-[-160px] bottom-[-220px] size-[860px] rounded-full blur-[130px]"
      :class="
        mood === 'brb'
          ? 'bg-[#d9a452]/10'
          : mood === 'ending'
            ? 'bg-[#f59e0b]/14'
            : 'bg-[#f97316]/12'
      "
    />

    <!-- Delicate geometric dot mesh -->
    <div class="scene-dots absolute inset-0 opacity-35" />

    <!-- Soft framing vignette -->
    <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(5,7,11,0.72)_100%)]" />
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
