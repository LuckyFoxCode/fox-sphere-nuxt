<script setup lang="ts">
// Единая верхняя шапка общей сцены `/overlay/scene`, прижата к правому верхнему углу и растёт влево:
// [ Таймер ] [ Босс ] [ Буст XP ] | [ Банк ] [ Уровень и XP ]
// Два режима (переключаются в админке):
// - full: ряд графитовых наклеек одной высоты (~56 px);
// - minimal: одна тонкая информативная плашка (~38 px) с разделителями.
import type { TimerColor } from '#shared/events';
import type { HeaderMode } from '#shared/widgets';
import { TIMER_SOUND, TIMER_SOUND_VOLUME, timerDigits } from '~/utils/timer';

const props = defineProps<{
  mode: HeaderMode;
  showHeader: boolean;
  showTimer: boolean;
  showRaidBoss: boolean;
}>();

const stream = useStreamStore();
const bank = useBankStore();
const boost = useBoostStore();
const timer = useTimerStore();
const countdown = useRaidBossCountdownStore();

const TIMER_DOT: Record<TimerColor, string> = {
  amber: 'bg-paper-amber',
  blue: 'bg-paper-blue',
  cyan: 'bg-paper-cyan',
  purple: 'bg-paper-purple',
  red: 'bg-paper-red',
  rose: 'bg-paper-rose',
};

const formatBoost = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
};

const formatCountdown = (total: number) => {
  if (total <= 0) return 'скоро';
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
};

const xpPercent = computed(() => {
  const state = stream.state;
  if (!state) return 0;
  const value = ((state.newXp - state.startXp) / (state.maxXp - state.startXp)) * 100;
  return Math.min(Math.max(value, 0), 100);
});

const hasTimer = computed(() => props.showTimer && Boolean(timer.timer));
const hasBoss = computed(() => props.showRaidBoss && Boolean(countdown.countdown));
const hasBoost = computed(() => props.showHeader && Boolean(boost.boost));
const hasXp = computed(() => props.showHeader && Boolean(stream.state));
const hasAnyMinimal = computed(() => hasTimer.value || hasBoss.value || hasBoost.value || props.showHeader);

const timerText = computed(() => timerDigits(timer.secondsLeft).join(''));

// В full-режиме звук окончания таймера играет TimerWidget; в minimal его нет в DOM — играем здесь
watch(
  () => timer.finished,
  () => {
    if (props.mode !== 'minimal' || !props.showTimer) return;
    const audio = new Audio(TIMER_SOUND);
    audio.volume = TIMER_SOUND_VOLUME;
    audio.play().catch((error) => console.warn(`звук таймера не проигран: ${TIMER_SOUND}`, error));
  },
);

// В минимальном режиме колесо стоит спокойно, а при пополнении банка делает плавный прокрут вместе с золотой вспышкой числа
const minWheel = ref<HTMLElement>();
const minBankFigure = ref<HTMLElement>();
let minAnimations: Animation[] = [];

const bumpMinimalBank = () => {
  minAnimations.forEach((animation) => animation.cancel());
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing: KeyframeAnimationOptions = { duration: 1050, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  const gold = '#ffd066';
  const ink = '#f2ecf6';
  const jump = (offset: number, transform: string): Keyframe => ({
    offset,
    color: gold,
    textShadow: '0 0 10px rgba(255, 181, 46, 0.9)',
    transform: calm ? 'none' : transform,
  });
  const rest: Keyframe = { color: ink, textShadow: '0 0 0 rgba(255, 181, 46, 0)', transform: 'none' };

  minAnimations = [
    minBankFigure.value?.animate(
      [rest, jump(0.22, 'translateY(-2px) scale(1.22)'), jump(0.5, 'scale(1.06)'), jump(0.75, 'none'), rest],
      timing,
    ),
    !calm
      ? minWheel.value?.animate(
          [{ transform: 'rotate(0deg)' }, { transform: 'rotate(540deg)' }],
          timing,
        )
      : undefined,
  ].filter((animation): animation is Animation => animation !== undefined);
};

watch(
  () => bank.total,
  (total, before) => {
    if (props.mode === 'minimal' && total !== null && typeof before === 'number' && total > before) {
      bumpMinimalBank();
    }
  },
);
</script>

<template>
  <header class="pointer-events-none absolute top-3 right-3 z-20 flex items-center justify-end">
    <Transition name="header-mode" mode="out-in">
      <!-- Обычный режим: единая линия графитовых наклеек одной высоты -->
      <div v-if="mode === 'full'" key="full" class="flex items-center gap-x-2">
        <TimerWidget v-if="showTimer" compact />
        <RaidBossCountdown v-if="showRaidBoss" inline />
        <StreamXpBoost v-if="showHeader" inline />
        <RouletteTicker v-if="showHeader" />
        <StreamXpWidget v-if="showHeader" />
      </div>

      <!-- Минимальный режим: одна тонкая информативная плашка справа налево -->
      <div
        v-else-if="hasAnyMinimal"
        key="minimal"
        class="minimal-bar flex h-9.5 items-center gap-x-3 rounded-xl border border-sticker-edge/50 bg-sticker-body/92 px-3 font-quicksand text-sticker-ink shadow-[0_6px_18px_rgba(0,0,0,0.38)] backdrop-blur-xs"
      >
        <!-- Таймер -->
        <div
          v-if="hasTimer && timer.timer"
          role="timer"
          :aria-label="`${timer.timer.title} — ${timerText}`"
          class="flex items-center gap-x-1.5"
          :class="{ 'opacity-65': timer.paused }"
        >
          <span class="size-2 shrink-0 rounded-full" :class="TIMER_DOT[timer.timer.color]" />
          <svg
            v-if="timer.paused"
            aria-hidden="true"
            viewBox="0 0 16 16"
            class="size-3 shrink-0 fill-current text-sticker-muted"
          >
            <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
            <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
          </svg>
          <span class="max-w-32 truncate text-xs font-semibold text-sticker-muted">{{ timer.timer.title }}</span>
          <span
            class="inline-block text-right text-sm font-bold tabular-nums"
            :class="timerText.length > 5 ? 'w-16' : 'w-11'"
          >
            {{ timerText }}
          </span>
        </div>

        <span v-if="hasTimer && (hasBoss || hasBoost || showHeader)" class="h-4 w-px bg-sticker-edge/20" />

        <!-- Отсчёт до рейд-босса -->
        <div
          v-if="hasBoss"
          role="status"
          :aria-label="`Босс через ${formatCountdown(countdown.secondsLeft)}`"
          class="flex items-center gap-x-1.5"
        >
          <IconSword aria-hidden="true" class="size-4 shrink-0 text-paper-red" />
          <span class="inline-block w-14 text-right text-sm font-bold tabular-nums">
            {{ formatCountdown(countdown.secondsLeft) }}
          </span>
        </div>

        <span v-if="hasBoss && (hasBoost || showHeader)" class="h-4 w-px bg-sticker-edge/20" />

        <!-- Буст XP -->
        <div
          v-if="hasBoost && boost.boost"
          role="status"
          :aria-label="`Опыт ×${boost.boost.multiplier}, осталось ${formatBoost(boost.secondsLeft)}`"
          class="flex items-center gap-x-1.5"
        >
          <IconLightning aria-hidden="true" class="size-4 shrink-0 text-paper-purple" />
          <span class="text-sm font-bold tabular-nums">×{{ boost.boost.multiplier }}</span>
          <span class="inline-block w-11 text-right text-sm font-semibold text-sticker-muted tabular-nums">
            {{ formatBoost(boost.secondsLeft) }}
          </span>
        </div>

        <span v-if="hasBoost && showHeader" class="h-4 w-px bg-sticker-edge/20" />

        <!-- Банк рулетки (без !spin, колесо крутится только при пополнении) -->
        <div v-if="showHeader" role="status" aria-label="Банк рулетки" class="flex items-center gap-x-1.5">
          <span ref="minWheel" class="inline-flex shrink-0">
            <IconLotteryWheel aria-hidden="true" class="size-4 text-sticker-rose" />
          </span>
          <span v-if="bank.total === null" aria-hidden="true" class="block h-3.5 w-11 animate-pulse rounded bg-sticker-track" />
          <span v-show="bank.total !== null" ref="minBankFigure" class="inline-block text-sm font-bold tabular-nums">
            {{ bank.total?.toLocaleString('en-US') }}
          </span>
        </div>

        <span v-if="showHeader && hasXp" class="h-4 w-px bg-sticker-edge/20" />

        <!-- Уровень и прогресс XP стрима -->
        <div v-if="hasXp && stream.state" class="flex items-center gap-x-2">
          <LevelBadge :level="stream.state.lvl" :size="24" />
          <div class="relative h-1.5 w-20 overflow-hidden rounded-full bg-sticker-track">
            <div
              class="h-full rounded-full bg-sticker-rose transition-[width] duration-700 ease-out"
              :style="{ width: `${xpPercent}%` }"
            >
              <div v-if="xpPercent > 0" class="ml-auto h-full w-1.5 rounded-full bg-sticker-mint" />
            </div>
          </div>
          <span class="text-xs font-bold text-sticker-mint tabular-nums">{{ Math.floor(xpPercent) }}%</span>
        </div>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.header-mode-enter-active,
.header-mode-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
}
.header-mode-enter-from,
.header-mode-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .header-mode-enter-active,
  .header-mode-leave-active {
    transition: opacity 1ms;
  }
  .header-mode-enter-from,
  .header-mode-leave-to {
    transform: none;
  }
}
</style>
