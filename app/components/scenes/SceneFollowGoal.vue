<script setup lang="ts">
// Compact Fox Glass Follow Goal pill for stream scenes (Starting, BRB, Chatting).
// Renders only when an active Twitch Creator Goal exists in useFollowGoalStore.
import { computeFollowGoalPercent } from '#shared/followers';

const followGoal = useFollowGoalStore();
const goal = computed(() => followGoal.goal);
const percent = computed(() => (goal.value ? computeFollowGoalPercent(goal.value) : 0));
</script>

<template>
  <GlassFrame
    v-if="goal"
    role="status"
    aria-live="polite"
    :aria-label="`${goal.description || 'Followers'}: ${goal.currentAmount} of ${goal.targetAmount} (${percent}%)`"
    class="flex h-12 min-w-56 flex-col justify-center gap-1 rounded-xl px-3.5"
    :highlight="goal.achieved"
  >
    <div class="flex items-center justify-between gap-3 text-[10.5px] leading-none">
      <span class="flex min-w-0 items-center gap-1 font-semibold tracking-[0.1em] text-zinc-300 uppercase">
        <IconPaw aria-hidden="true" class="size-3 shrink-0 text-glass-brass" />
        <span class="truncate">{{ goal.description || 'Followers' }}</span>
      </span>
      <span class="fox-mono shrink-0 font-bold text-glass-brass-text">
        {{ goal.currentAmount.toLocaleString('en-US') }}
        <span class="font-medium text-zinc-400">/ {{ goal.targetAmount.toLocaleString('en-US') }}</span>
      </span>
    </div>
    <div
      class="h-1.5 w-full overflow-hidden rounded-full bg-white/12"
      role="progressbar"
      :aria-valuenow="percent"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div
        class="fox-xp-bar h-full rounded-full transition-[width] duration-700 ease-out"
        :style="{ width: `${percent}%` }"
      />
    </div>
  </GlassFrame>
</template>
