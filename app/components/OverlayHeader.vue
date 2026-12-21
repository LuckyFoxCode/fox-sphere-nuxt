<script setup lang="ts">
// Единая верхняя шапка общей сцены `/overlay/scene` в теме Fox Glass, прижата к правому верхнему углу:
// - full: единая стеклянная лента (таймер, босс, буст XP, банк !spin) + gap-7 + вынесенный круглый LevelBadge поверх XP-панели;
// - minimal: одна тонкая стеклянная полоска (~38 px) без овсяного контура.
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
  amber: 'bg-amber-300',
  blue: 'bg-sky-300',
  cyan: 'bg-teal-300',
  purple: 'bg-purple-300',
  red: 'bg-rose-300',
  rose: 'bg-pink-300',
};

const formatBoost = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
};

const formatCountdown = (total: number) => {
  if (total <= 0) return 'soon';
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
};

const formatXp = (value: number): string => {
  if (value >= 10_000) {
    const compact = (value / 1000).toFixed(1).replace(/\.0$/, '');
    return `${compact}k`;
  }
  return value.toLocaleString('en-US');
};

const xpPercent = computed(() => {
  const state = stream.state;
  if (!state) return 0;
  const range = state.maxXp - state.startXp;
  if (range <= 0) return 0;
  const value = ((state.newXp - state.startXp) / range) * 100;
  return Math.min(Math.max(value, 0), 100);
});

const hasTimer = computed(() => props.showTimer && Boolean(timer.timer));
const hasBoss = computed(() => props.showRaidBoss && Boolean(countdown.countdown));
const hasBoost = computed(() => props.showHeader && Boolean(boost.boost));
const hasXp = computed(() => props.showHeader && Boolean(stream.state));
const hasRibbon = computed(() => hasTimer.value || hasBoss.value || hasBoost.value || props.showHeader);
const hasAny = computed(() => hasRibbon.value || hasXp.value);

const timerText = computed(() => timerDigits(timer.secondsLeft).join(''));

// Звук окончания таймера играем здесь, в обоих режимах шапки
watch(
  () => timer.finished,
  () => {
    if (!props.showTimer) return;
    const audio = new Audio(TIMER_SOUND);
    audio.volume = TIMER_SOUND_VOLUME;
    audio.play().catch((error) => console.warn(`звук таймера не проигран: ${TIMER_SOUND}`, error));
  },
);

// Колесо стоит спокойно, а при пополнении банка делает плавный прокрут вместе с золотой вспышкой числа
const wheelRef = useTemplateRef<HTMLElement>('wheel');
const bankFigureRef = useTemplateRef<HTMLElement>('bankFigure');
let bankAnimations: Animation[] = [];

const bumpBank = () => {
  bankAnimations.forEach((animation) => animation.cancel());
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing: KeyframeAnimationOptions = { duration: 1050, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  const gold = '#ffd066';
  const restColor = '#f7e3bd';
  const jump = (offset: number, transform: string): Keyframe => ({
    offset,
    color: gold,
    textShadow: '0 0 10px rgba(255, 181, 46, 0.9)',
    transform: calm ? 'none' : transform,
  });
  const rest: Keyframe = { color: restColor, textShadow: '0 0 0 rgba(255, 181, 46, 0)', transform: 'none' };

  bankAnimations = [
    bankFigureRef.value?.animate(
      [rest, jump(0.22, 'translateY(-2px) scale(1.2)'), jump(0.5, 'scale(1.06)'), jump(0.75, 'none'), rest],
      timing,
    ),
    !calm
      ? wheelRef.value?.animate(
          [{ transform: 'rotate(0deg)' }, { transform: 'rotate(540deg)' }],
          timing,
        )
      : undefined,
  ].filter((animation): animation is Animation => animation !== undefined);
};

watch(
  () => bank.total,
  (total, before) => {
    if (total !== null && typeof before === 'number' && total > before) {
      bumpBank();
    }
  },
);

onBeforeUnmount(() => {
  bankAnimations.forEach((animation) => animation.cancel());
  bankAnimations = [];
});
</script>

<template>
  <header class="pointer-events-none absolute top-4 right-5 z-20 flex items-center justify-end">
    <Transition name="header-mode" mode="out-in">
      <!-- Полный режим: единая стеклянная лента + gap-7 + вынесенный круглый медальон уровня -->
      <div v-if="mode === 'full' && hasAny" key="full" class="flex items-center gap-7">
        <GlassFrame
          v-if="hasRibbon"
          class="flex h-11 items-center rounded-xl px-1.5"
        >
          <!-- Таймер -->
          <div
            v-if="hasTimer && timer.timer"
            role="timer"
            :aria-label="`${timer.timer.title} — ${timerText}`"
            class="flex items-center gap-2 px-3"
            :class="{ 'opacity-65': timer.paused }"
          >
            <span class="size-1.5 shrink-0 rounded-full" :class="TIMER_DOT[timer.timer.color]" />
            <IconPause v-if="timer.paused" aria-hidden="true" class="size-3 shrink-0 text-zinc-400" />
            <span class="max-w-36 truncate text-xs font-medium text-zinc-300/85">{{ timer.timer.title }}</span>
            <span
              class="fox-mono inline-block text-right text-sm font-semibold text-white"
              :class="timerText.length > 5 ? 'min-w-16' : 'min-w-11'"
            >
              {{ timerText }}
            </span>
          </div>

          <span v-if="hasTimer && (hasBoss || hasBoost || showHeader)" class="fox-divider h-4 w-px shrink-0" />

          <!-- Отсчёт до рейд-босса -->
          <div
            v-if="hasBoss"
            role="status"
            :aria-label="`Boss in ${formatCountdown(countdown.secondsLeft)}`"
            class="flex items-center gap-1.5 px-3"
          >
            <IconSword aria-hidden="true" class="size-3.5 shrink-0 text-rose-300" />
            <span class="fox-mono inline-block min-w-12 text-right text-sm font-semibold text-rose-100">
              {{ formatCountdown(countdown.secondsLeft) }}
            </span>
          </div>

          <span v-if="hasBoss && (hasBoost || showHeader)" class="fox-divider h-4 w-px shrink-0" />

          <!-- Буст XP -->
          <div
            v-if="hasBoost && boost.boost"
            role="status"
            :aria-label="`XP ×${boost.boost.multiplier}, ${formatBoost(boost.secondsLeft)} left`"
            class="flex items-center gap-1.5 px-3"
          >
            <IconLightning aria-hidden="true" class="size-3.5 shrink-0 text-glass-brass" />
            <span class="fox-mono text-sm font-bold text-[#f5d08e]">×{{ boost.boost.multiplier }}</span>
            <span class="fox-mono inline-block min-w-11 text-right text-xs text-zinc-400">
              {{ formatBoost(boost.secondsLeft) }}
            </span>
          </div>

          <span v-if="hasBoost && showHeader" class="fox-divider h-4 w-px shrink-0" />

          <!-- Банк рулетки -->
          <div
            v-if="showHeader"
            role="status"
            aria-label="Take the roulette bank — command !spin"
            class="flex items-center gap-2 px-3"
          >
            <span ref="wheel" class="inline-flex shrink-0">
              <IconLotteryWheel aria-hidden="true" class="size-4 text-[#e0b265]" />
            </span>
            <span v-if="bank.total === null" aria-hidden="true" class="block h-3.5 w-12 animate-pulse rounded bg-white/12" />
            <span v-show="bank.total !== null" ref="bankFigure" class="fox-mono inline-block text-sm font-bold text-glass-brass-text">
              {{ bank.total?.toLocaleString('en-US') }}
            </span>
            <span class="rounded bg-amber-200/14 px-1.5 py-0.5 font-mono-hud text-[11px] font-semibold text-[#f3d49b]">
              !spin
            </span>
          </div>
        </GlassFrame>

        <!-- Вынесенный круглый медальон уровня поверх левого края XP-панели -->
        <div v-if="hasXp && stream.state" class="relative flex items-center">
          <GlassFrame class="flex h-11 w-56 items-center rounded-xl pr-3.5 pl-10">
            <div class="flex w-full flex-col gap-1.5">
              <div class="flex items-baseline justify-between text-[11.5px] leading-none">
                <span class="font-medium text-zinc-300/90 tabular-nums">
                  {{ formatXp(stream.state.newXp) }} / {{ formatXp(stream.state.maxXp) }}
                </span>
                <span class="fox-mono inline-block w-8 text-right font-bold text-glass-brass-soft">{{ Math.floor(xpPercent) }}%</span>
              </div>
              <div
                class="h-1.5 w-full overflow-hidden rounded-full bg-white/12"
                role="progressbar"
                :aria-valuenow="Math.floor(xpPercent)"
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div
                  class="fox-xp-bar h-full rounded-full transition-[width] duration-700 ease-out"
                  :style="{ width: `${xpPercent}%` }"
                />
              </div>
            </div>
          </GlassFrame>

          <div class="fox-medallion-ring absolute -left-5 flex size-14 items-center justify-center rounded-full">
            <LevelBadge :level="stream.state.lvl" :size="48" />
          </div>
        </div>
      </div>

      <!-- Минимальный режим: одна тонкая стеклянная полоска без овсяного контура -->
      <GlassFrame
        v-else-if="hasAny"
        key="minimal"
        class="flex h-9.5 items-center gap-x-3 rounded-xl px-3"
      >
        <!-- Таймер -->
        <div
          v-if="hasTimer && timer.timer"
          role="timer"
          :aria-label="`${timer.timer.title} — ${timerText}`"
          class="flex items-center gap-x-1.5"
          :class="{ 'opacity-65': timer.paused }"
        >
          <span class="size-1.5 shrink-0 rounded-full" :class="TIMER_DOT[timer.timer.color]" />
          <IconPause v-if="timer.paused" aria-hidden="true" class="size-3 shrink-0 text-zinc-400" />
          <span class="max-w-32 truncate text-xs font-medium text-zinc-300/85">{{ timer.timer.title }}</span>
          <span
            class="fox-mono inline-block text-right text-sm font-semibold text-white"
            :class="timerText.length > 5 ? 'w-16' : 'w-11'"
          >
            {{ timerText }}
          </span>
        </div>

        <span v-if="hasTimer && (hasBoss || hasBoost || showHeader)" class="fox-divider h-4 w-px shrink-0" />

        <!-- Отсчёт до рейд-босса -->
        <div
          v-if="hasBoss"
          role="status"
          :aria-label="`Boss in ${formatCountdown(countdown.secondsLeft)}`"
          class="flex items-center gap-x-1.5"
        >
          <IconSword aria-hidden="true" class="size-3.5 shrink-0 text-rose-300" />
          <span class="fox-mono inline-block w-14 text-right text-sm font-semibold text-rose-100">
            {{ formatCountdown(countdown.secondsLeft) }}
          </span>
        </div>

        <span v-if="hasBoss && (hasBoost || showHeader)" class="fox-divider h-4 w-px shrink-0" />

        <!-- Буст XP -->
        <div
          v-if="hasBoost && boost.boost"
          role="status"
          :aria-label="`XP ×${boost.boost.multiplier}, ${formatBoost(boost.secondsLeft)} left`"
          class="flex items-center gap-x-1.5"
        >
          <IconLightning aria-hidden="true" class="size-3.5 shrink-0 text-glass-brass" />
          <span class="fox-mono text-sm font-bold text-[#f5d08e]">×{{ boost.boost.multiplier }}</span>
          <span class="fox-mono inline-block w-11 text-right text-xs text-zinc-400">
            {{ formatBoost(boost.secondsLeft) }}
          </span>
        </div>

        <span v-if="hasBoost && showHeader" class="fox-divider h-4 w-px shrink-0" />

        <!-- Банк рулетки -->
        <div v-if="showHeader" role="status" aria-label="Roulette bank" class="flex items-center gap-x-1.5">
          <span ref="wheel" class="inline-flex shrink-0">
            <IconLotteryWheel aria-hidden="true" class="size-4 text-[#e0b265]" />
          </span>
          <span v-if="bank.total === null" aria-hidden="true" class="block h-3.5 w-11 animate-pulse rounded bg-white/12" />
          <span v-show="bank.total !== null" ref="bankFigure" class="fox-mono inline-block text-sm font-bold text-glass-brass-text">
            {{ bank.total?.toLocaleString('en-US') }}
          </span>
        </div>

        <span v-if="showHeader && hasXp" class="fox-divider h-4 w-px shrink-0" />

        <!-- Уровень и прогресс XP стрима -->
        <div v-if="hasXp && stream.state" class="flex items-center gap-x-1.5">
          <!-- У SVG кольца ~28% прозрачных полей, поэтому size=36 даёт видимый круг ~26px и не раздувает полоску h-9.5 -->
          <LevelBadge :level="stream.state.lvl" :size="36" class="-my-1" />
          <div class="relative h-1.5 w-20 overflow-hidden rounded-full bg-white/12">
            <div
              class="fox-xp-bar h-full rounded-full transition-[width] duration-700 ease-out"
              :style="{ width: `${xpPercent}%` }"
            />
          </div>
          <span class="fox-mono inline-block w-9 text-right text-xs font-bold text-glass-brass-soft">{{ Math.floor(xpPercent) }}%</span>
        </div>
      </GlassFrame>
    </Transition>
  </header>
</template>

<style scoped>
.header-mode-enter-active,
.header-mode-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms var(--glass-ease-out);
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
