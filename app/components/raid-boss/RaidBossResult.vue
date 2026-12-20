<script setup lang="ts">
// Итог боя поверх арены: победа с сундуком и банком, поражение или «босс ушёл» (вступило меньше двух).
import type { RaidBossEndPayload } from '#shared/events';

const props = defineProps<{ result: RaidBossEndPayload; bossName: string }>();

const COUNT_DELAY_MS = 900;
const COUNT_MS = 1800;
const shown = ref(0);
let frame = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  if (props.result.outcome !== 'won') return;
  timer = setTimeout(() => {
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / COUNT_MS, 1);
      shown.value = Math.round(props.result.pot * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }, COUNT_DELAY_MS);
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
});
</script>

<template>
  <div class="result absolute inset-0 flex flex-col items-center justify-center gap-y-3 bg-glass-obsidian/84">
    <template v-if="result.outcome === 'won'">
      <RouletteConfetti />
      <div class="relative text-4xl font-extrabold tracking-wider text-[#ffd066] uppercase [text-shadow:0_3px_0_rgba(0,0,0,0.45)]">
        {{ bossName }} defeated!
      </div>
      <RaidBossChest class="mt-4" />
      <div class="fox-mono relative text-5xl leading-none font-bold text-[#ffd066] [text-shadow:0_3px_0_rgba(0,0,0,0.4)]">
        +{{ shown.toLocaleString('en-US') }}
        <span class="font-rubik text-2xl">coins split among {{ result.count }}</span>
      </div>
      <div
        v-if="result.lastHit"
        class="relative text-lg font-bold text-white"
      >
        Last hit: <span class="text-rose-300">{{ result.lastHit.displayName }}</span>
      </div>
      <ol class="relative flex gap-x-6 text-base font-semibold text-zinc-100">
        <li
          v-for="(entry, index) in result.top"
          :key="entry.userId"
          class="max-w-52 truncate"
        >
          <span class="text-zinc-400">{{ index + 1 }}.</span> {{ entry.displayName }}
          <span class="fox-mono text-glass-brass-soft">· {{ entry.damage }}</span>
        </li>
      </ol>
    </template>

    <template v-else-if="result.outcome === 'lost'">
      <div class="text-4xl font-extrabold tracking-wider text-rose-300 uppercase">Boss stood strong</div>
      <div class="text-lg font-medium text-zinc-300/90">{{ bossName }} escaped. Everyone earns a small bravery reward</div>
    </template>

    <template v-else>
      <div class="text-3xl font-extrabold tracking-wider text-white uppercase">Boss left</div>
      <div class="text-lg font-medium text-zinc-400">Not enough fighters: at least 2 required</div>
    </template>
  </div>
</template>

<style scoped>
.result {
  animation: fade 400ms ease-out both;
}
@keyframes fade {
  from {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .result {
    animation: none;
  }
}
</style>
