<script setup lang="ts">
// Компактный чеклист задач эфира (Focus / Task Checklist, widget:task) в стиле Fox Glass.
// - На /overlay/scene показывает заголовок с прогрессом и 1–5 коротких строк с галочками.
// - В режиме compact (chatting, brb) показывает одну строку: текущая задача + счётчик N/M.
// Без backdrop-filter (OBS).
import { summarizeTasks } from '#shared/task';

withDefaults(
  defineProps<{
    /** Компактная высота h-11 для встроенных рядов на chatting / brb (вровень с SceneBrand и OverlayHeader) */
    compact?: boolean;
  }>(),
  { compact: false },
);

const taskStore = useTaskStore();
const list = computed(() => taskStore.task);
const summary = computed(() => summarizeTasks(list.value));
const ratio = computed(() => summary.value.percent / 100);
const counterText = computed(() => `${summary.value.done}/${summary.value.total}`);

const ariaLabel = computed(() => {
  if (!list.value || summary.value.total === 0) return '';
  if (summary.value.allDone) return `Focus checklist completed: ${counterText.value}`;
  const current = summary.value.active ? `, current: ${summary.value.active.title}` : '';
  return `Focus checklist: ${counterText.value}${current}`;
});

const countRef = useTemplateRef<HTMLElement>('doneCount');
let countAnimation: Animation | undefined;

const bumpCount = () => {
  countAnimation?.cancel();
  const el = countRef.value;
  if (!el) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing: KeyframeAnimationOptions = { duration: 750, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  const peak = (offset: number, transform: string): Keyframe => ({
    offset,
    color: '#ffd066',
    textShadow: '0 0 10px rgba(255, 181, 46, 0.8)',
    transform: calm ? 'none' : transform,
  });
  const rest: Keyframe = { color: '#f7e3bd', textShadow: '0 0 0 rgba(255, 181, 46, 0)', transform: 'none' };
  countAnimation = el.animate([rest, peak(0.25, 'translateY(-1px) scale(1.14)'), peak(0.58, 'scale(1.03)'), rest], timing);
};

watch(
  () => summary.value.done,
  (done, prev) => {
    if (typeof prev === 'number' && done > prev) bumpCount();
  },
);

onBeforeUnmount(() => {
  countAnimation?.cancel();
  countAnimation = undefined;
});
</script>

<template>
  <Transition name="music-fade" mode="out-in">
    <!-- Компактный режим (chatting / brb): одна строка h-12 с текущей задачей и счётчиком -->
    <GlassFrame
      v-if="list && summary.total > 0 && compact"
      key="compact"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-label="ariaLabel"
      :highlight="summary.allDone"
      class="pointer-events-none flex h-11 max-w-88 min-w-52 flex-col justify-center overflow-hidden rounded-xl px-3.5"
    >
      <div class="flex items-center justify-between gap-2.5">
        <div class="flex min-w-0 items-center gap-2">
          <IconCheck v-if="summary.allDone" class="size-3.5 shrink-0 text-glass-brass-soft" />
          <IconTarget v-else class="size-3.5 shrink-0 text-glass-brass" />
          <span
            class="truncate text-[13px] leading-tight font-semibold"
            :class="summary.allDone ? 'text-glass-brass-text' : 'text-white'"
          >
            {{ summary.allDone ? 'All tasks done' : summary.active?.title }}
          </span>
        </div>

        <span
          ref="doneCount"
          class="fox-mono shrink-0 text-xs leading-none font-bold text-glass-brass-text"
        >
          {{ counterText }}
        </span>
      </div>

      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
        <div
          class="fox-xp-bar h-full w-full origin-left transition-transform duration-700 ease-out"
          :style="{ transform: `scaleX(${ratio})` }"
        />
      </div>
    </GlassFrame>

    <!-- Полный режим (/overlay/scene): шапка + до 5 коротких строк с галочками -->
    <GlassFrame
      v-else-if="list && summary.total > 0"
      key="full"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-label="ariaLabel"
      :highlight="summary.allDone"
      class="pointer-events-none flex w-80 flex-col gap-2 overflow-hidden rounded-xl px-3.5 pt-2.5 pb-3"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <IconCheck v-if="summary.allDone" class="size-3.5 shrink-0 text-glass-brass-soft" />
          <IconTarget v-else class="size-3.5 shrink-0 text-glass-brass" />
          <span class="text-[10.5px] leading-none font-bold tracking-[0.14em] text-zinc-300/90 uppercase">
            Focus
          </span>
        </div>

        <div class="flex items-center gap-1.5">
          <span
            v-if="summary.allDone"
            class="rounded bg-amber-200/14 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-[0.12em] text-glass-brass-soft uppercase"
          >
            Done
          </span>
          <span ref="doneCount" class="fox-mono text-xs leading-none font-bold text-glass-brass-text">
            {{ counterText }}
          </span>
        </div>
      </div>

      <ul class="flex flex-col gap-1.5">
        <li
          v-for="(item, idx) in list.items"
          :key="item.id"
          class="flex min-w-0 items-center gap-2 text-[13px] leading-snug"
        >
          <span
            aria-hidden="true"
            class="flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border"
            :class="
              item.done
                ? 'border-glass-brass-soft/80 bg-amber-200/20 text-glass-brass-soft'
                : idx === summary.activeIndex
                  ? 'border-glass-brass bg-amber-200/10'
                  : 'border-white/25 bg-white/[0.03]'
            "
          >
            <IconCheck v-if="item.done" class="size-2.5" />
            <span v-else-if="idx === summary.activeIndex" class="size-1.5 rounded-full bg-glass-brass" />
          </span>

          <span
            class="truncate"
            :class="
              item.done
                ? 'text-zinc-400/80 line-through decoration-zinc-400/60'
                : idx === summary.activeIndex
                  ? 'font-semibold text-white'
                  : 'text-zinc-300/90'
            "
          >
            {{ item.title }}
          </span>
        </li>
      </ul>

      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
        <div
          class="fox-xp-bar h-full w-full origin-left transition-transform duration-700 ease-out"
          :style="{ transform: `scaleX(${ratio})` }"
        />
      </div>
    </GlassFrame>
  </Transition>
</template>
