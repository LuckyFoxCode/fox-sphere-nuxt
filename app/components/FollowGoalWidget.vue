<script setup lang="ts">
// Виджет цели фолловеров (Twitch Creator Goals) на общей сцене `/overlay/scene` в стиле Fox Glass.
// Расположен справа сверху сразу под OverlayHeader; два режима (full / minimal) переключаются в админке.
import { computeFollowGoalPercent } from '#shared/followers';
import type { FollowGoalMode, HeaderMode } from '#shared/widgets';

const props = defineProps<{
  mode: FollowGoalMode;
  headerMode: HeaderMode;
  showHeader: boolean;
  showTimer: boolean;
  showRaidBoss: boolean;
}>();

const followGoal = useFollowGoalStore();
const stream = useStreamStore();
const timer = useTimerStore();
const countdown = useRaidBossCountdownStore();

const goal = computed(() => followGoal.goal);
const percent = computed(() => (goal.value ? computeFollowGoalPercent(goal.value) : 0));
const ratio = computed(() => percent.value / 100);
const label = computed(() => goal.value?.description.trim() || 'Followers');
const currentText = computed(() => goal.value?.currentAmount.toLocaleString('en-US') ?? '0');
const targetText = computed(() => goal.value?.targetAmount.toLocaleString('en-US') ?? '0');

// Подстраиваем отступ сверху под фактическое наличие и высоту шапки
const headerVisible = computed(
  () =>
    props.showHeader ||
    (props.showTimer && Boolean(timer.timer)) ||
    (props.showRaidBoss && Boolean(countdown.countdown)) ||
    (props.showHeader && Boolean(stream.state)),
);
const topClass = computed(() => {
  if (!headerVisible.value) return 'top-4';
  return props.headerMode === 'minimal' ? 'top-16' : 'top-19';
});

const ariaLabel = computed(() => {
  if (!goal.value) return '';
  const base = `${label.value}: ${goal.value.currentAmount} of ${goal.value.targetAmount} (${percent.value}%)`;
  return goal.value.achieved ? `${base}, goal reached` : base;
});

// Мягкая латунная вспышка и лёгкий подпрыг числа при росте счётчика (как у банка в шапке)
const countRef = useTemplateRef<HTMLElement>('count');
let countAnimation: Animation | undefined;

const bumpCount = () => {
  countAnimation?.cancel();
  const el = countRef.value;
  if (!el) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing: KeyframeAnimationOptions = { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  const gold = '#ffd066';
  const restColor = '#f7e3bd';
  const peak = (offset: number, transform: string): Keyframe => ({
    offset,
    color: gold,
    textShadow: '0 0 10px rgba(255, 181, 46, 0.85)',
    transform: calm ? 'none' : transform,
  });
  const rest: Keyframe = { color: restColor, textShadow: '0 0 0 rgba(255, 181, 46, 0)', transform: 'none' };
  countAnimation = el.animate(
    [rest, peak(0.24, 'translateY(-1.5px) scale(1.16)'), peak(0.55, 'scale(1.04)'), rest],
    timing,
  );
};

watch(
  () => [goal.value?.id, goal.value?.currentAmount] as const,
  ([id, current], [prevId, prevCurrent]) => {
    if (id && id === prevId && typeof current === 'number' && typeof prevCurrent === 'number' && current > prevCurrent) {
      bumpCount();
    }
  },
);

onBeforeUnmount(() => {
  countAnimation?.cancel();
  countAnimation = undefined;
});
</script>

<template>
  <aside
    class="pointer-events-none absolute right-5 z-20 flex justify-end transition-[top] duration-200 ease-out"
    :class="topClass"
  >
    <Transition name="music-fade" mode="out-in">
      <!-- Минимальный режим: тонкая плашка h-9.5 (38 px), в стиле OverlayHeader minimal и MusicWidget minimal -->
      <GlassFrame
        v-if="goal && mode === 'minimal'"
        key="minimal"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        :aria-label="ariaLabel"
        :highlight="goal.achieved"
        class="flex h-9.5 w-fit max-w-72 items-center gap-x-2 overflow-hidden rounded-xl px-3"
      >
        <IconPaw aria-hidden="true" class="size-3.5 shrink-0 text-glass-brass" />
        <span class="fox-mono inline-flex items-baseline gap-1 text-sm leading-none">
          <span ref="count" class="inline-block font-bold text-glass-brass-text">{{ currentText }}</span>
          <span class="text-xs font-medium text-zinc-400">/ {{ targetText }}</span>
        </span>
        <span class="fox-divider h-3.5 w-px shrink-0" />
        <span
          v-if="goal.achieved"
          class="rounded bg-amber-200/14 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-[0.12em] text-glass-brass-soft uppercase"
        >
          Done
        </span>
        <span v-else class="fox-mono inline-block w-8 text-right text-xs font-bold text-glass-brass-soft">
          {{ percent }}%
        </span>

        <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
          <div
            class="fox-xp-bar h-full w-full origin-left transition-transform duration-700 ease-out"
            :style="{ transform: `scaleX(${ratio})` }"
          />
        </div>
      </GlassFrame>

      <!-- Полный режим: компактная карточка Fox Glass под панелью XP шапки -->
      <GlassFrame
        v-else-if="goal"
        key="full"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        :aria-label="ariaLabel"
        :highlight="goal.achieved"
        class="flex w-60 flex-col gap-1.5 rounded-xl px-3.5 py-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-1.5">
            <IconPaw aria-hidden="true" class="size-3.5 shrink-0 text-glass-brass" />
            <span class="truncate text-[11px] leading-none font-semibold tracking-[0.06em] text-zinc-300/90 uppercase">
              {{ label }}
            </span>
          </div>
          <span
            v-if="goal.achieved"
            class="shrink-0 rounded bg-amber-200/14 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-[0.12em] text-glass-brass-soft uppercase"
          >
            Done
          </span>
          <span v-else class="fox-mono shrink-0 text-[11px] leading-none font-bold text-glass-brass-soft">
            {{ percent }}%
          </span>
        </div>

        <div class="flex items-baseline justify-between gap-2">
          <span class="fox-mono inline-flex items-baseline gap-1 leading-none">
            <span ref="count" class="inline-block text-sm font-bold text-glass-brass-text">{{ currentText }}</span>
            <span class="text-xs font-medium text-zinc-400">/ {{ targetText }}</span>
          </span>
          <span v-if="goal.achieved" class="text-[11px] leading-none font-medium text-glass-brass-soft/90">
            Goal reached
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
    </Transition>
  </aside>
</template>
