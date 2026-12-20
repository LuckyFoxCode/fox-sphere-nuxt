<script setup lang="ts">
// Полоска здоровья босса: заливка уходит быстро, светлый «хвост» догоняет медленнее. Две насечки на
// двух третях и трети: там босс меняет фазу. У хвоста нет задержки: удары идут десятки раз в секунду,
// и задержка, которая сбрасывается каждым ударом, не дала бы ему сдвинуться вовсе.
import { RAID_BOSS_PHASE_AT, raidBossPhase } from '#shared/raidBoss';

const props = defineProps<{ value: number; max: number }>();

const pct = computed(() => (props.max > 0 ? Math.max(0, Math.min(100, (props.value / props.max) * 100)) : 0));
const color = computed(() => {
  const phase = raidBossPhase(props.value, props.max);
  return phase === 0 ? 'var(--sticker-mint)' : phase === 1 ? '#e6b450' : 'var(--sticker-rose)';
});
const notches = RAID_BOSS_PHASE_AT.map((at) => at * 100);
</script>

<template>
  <div class="relative h-7 w-full overflow-hidden rounded-full border-2 border-amber-200/35 bg-glass-obsidian/90">
    <div
      class="hp-lag absolute inset-y-0 left-0 bg-white/60"
      :style="{ width: pct + '%' }"
    />
    <div
      class="hp-fill absolute inset-y-0 left-0"
      :style="{ width: pct + '%', background: color }"
    />
    <div
      v-for="at in notches"
      :key="at"
      class="absolute inset-y-0 w-0.5 bg-amber-200/55"
      :style="{ left: at + '%' }"
    />
    <div class="hp-text fox-mono absolute inset-0 flex items-center justify-center text-sm leading-none font-bold text-white">
      {{ Math.ceil(value) }} / {{ Math.round(max) }}
    </div>
  </div>
</template>

<style scoped>
.hp-fill {
  transition:
    width 220ms ease-out,
    background-color 300ms;
}
.hp-lag {
  transition: width 700ms ease-out;
}
.hp-text {
  -webkit-text-stroke: 3px #1b1620;
  paint-order: stroke fill;
  letter-spacing: 0.02em;
}
</style>
