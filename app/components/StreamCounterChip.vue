<script setup lang="ts">
// Компактный чип счётчика эфира (Stream Counter, widget:counter) в стиле Fox Glass.
// Без backdrop-filter (OBS). Число всегда tabular-nums (fox-mono).
withDefaults(
  defineProps<{
    /** Тонкая высота h-9.5 (38 px) в одну линию с MusicWidget minimal и OverlayHeader minimal */
    slim?: boolean;
  }>(),
  { slim: false },
);

const counterStore = useCounterStore();
const counter = computed(() => counterStore.counter);

const formattedValue = computed(() =>
  counter.value ? counter.value.value.toLocaleString('en-US') : '0',
);

const ariaLabel = computed(() =>
  counter.value ? `${counter.value.label}: ${counter.value.value}` : '',
);

const valueRef = useTemplateRef<HTMLElement>('valueEl');
let bumpAnimation: Animation | undefined;

const bumpValue = (increased: boolean) => {
  bumpAnimation?.cancel();
  const el = valueRef.value;
  if (!el) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing: KeyframeAnimationOptions = { duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  const peakColor = increased ? '#ffd066' : '#fda4af';
  const peakShadow = increased
    ? '0 0 10px rgba(255, 181, 46, 0.8)'
    : '0 0 10px rgba(251, 113, 133, 0.65)';
  const peak: Keyframe = {
    offset: 0.24,
    color: peakColor,
    textShadow: peakShadow,
    transform: calm ? 'none' : increased ? 'translateY(-1px) scale(1.16)' : 'translateY(1px) scale(0.94)',
  };
  const rest: Keyframe = {
    color: '#f7e3bd',
    textShadow: '0 0 0 rgba(255, 181, 46, 0)',
    transform: 'none',
  };
  bumpAnimation = el.animate([rest, peak, rest], timing);
};

watch(
  () => counter.value?.value,
  (val, prev) => {
    if (typeof val === 'number' && typeof prev === 'number' && val !== prev) {
      bumpValue(val > prev);
    }
  },
);

onBeforeUnmount(() => {
  bumpAnimation?.cancel();
  bumpAnimation = undefined;
});
</script>

<template>
  <Transition name="music-fade" mode="out-in">
    <GlassFrame
      v-if="counter"
      key="counter"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-label="ariaLabel"
      class="pointer-events-none flex w-fit max-w-72 items-center gap-2.5 overflow-hidden rounded-xl px-3.5"
      :class="slim ? 'h-9.5' : 'h-12'"
    >
      <IconCounter class="size-3.5 shrink-0 text-glass-brass" />
      <span class="truncate text-[11px] leading-none font-bold tracking-[0.12em] text-zinc-300/90 uppercase">
        {{ counter.label }}
      </span>
      <span class="fox-divider h-4 w-px shrink-0" aria-hidden="true" />
      <span
        ref="valueEl"
        class="fox-mono shrink-0 text-base leading-none font-bold text-glass-brass-text tabular-nums"
      >
        {{ formattedValue }}
      </span>
    </GlassFrame>
  </Transition>
</template>
