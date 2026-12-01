<script setup lang="ts">
// Обороты монет канала по отрезкам времени: приход вверх от нулевой линии, расход вниз. Чистый SVG,
// ширина берётся из реального размера блока. Подсказка по наведению показывает период и итоги отрезка.
import type { FlowBucket } from '#shared/economyStats';
import { fill, INTL_LOCALES, type SiteLocale } from '#shared/siteLocale';
import { siteText } from '#shared/siteText';

// locale — язык сайта для зрителей; админка не передаёт его и остаётся русской
const props = withDefaults(defineProps<{ buckets: readonly FlowBucket[]; size: number; locale?: SiteLocale }>(), {
  locale: 'ru',
});
const t = computed(() => siteText(props.locale).economy.report);
const intl = computed(() => INTL_LOCALES[props.locale]);
const formatNumber = (value: number): string => new Intl.NumberFormat(intl.value).format(value);

const H = 220;
const AXIS_H = 22;
const PAD_L = 56;
const PAD_R = 10;
const DAY_MS = 86_400_000;

const box = useTemplateRef<HTMLElement>('box');
const width = ref(760);
onMounted(() => {
  if (!box.value) return;
  width.value = Math.max(320, box.value.clientWidth);
  const observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = Math.max(320, Math.round(entry.contentRect.width));
  });
  observer.observe(box.value);
  onBeforeUnmount(() => observer.disconnect());
});

const plotW = computed(() => width.value - PAD_L - PAD_R);
const slot = computed(() => plotW.value / props.buckets.length);
const cx = (index: number): number => PAD_L + slot.value * (index + 0.5);
const mid = H / 2;

// Шкала: круглый максимум, чтобы деления читались
const top = computed(() => {
  const max = Math.max(1, ...props.buckets.map((bucket) => Math.max(bucket.income, bucket.expense)));
  const pow = 10 ** Math.floor(Math.log10(max));
  return ([1, 2, 2.5, 5, 10].map((m) => m * pow).find((value) => value >= max) ?? 10 * pow) as number;
});
const scale = (value: number): number => (value / top.value) * (mid - 10);
const ticks = computed(() => [top.value, top.value / 2]);

const barWidth = computed(() => Math.min(30, Math.max(3, slot.value * 0.62)));
const hourly = computed(() => props.size < DAY_MS);
const label = (time: number): string =>
  hourly.value
    ? new Date(time).toLocaleString(intl.value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : new Date(time).toLocaleDateString(intl.value, { day: 'numeric', month: 'short' });
const axis = computed(() => {
  const every = Math.max(1, Math.ceil(props.buckets.length / Math.max(2, Math.floor(plotW.value / 90))));
  return props.buckets.map((bucket, index) => ({ index, text: label(bucket.start) })).filter((item) => item.index % every === 0);
});

const hovered = ref<number | null>(null);
const onMove = (event: PointerEvent) => {
  const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
  const index = Math.floor((event.clientX - rect.left - PAD_L) / slot.value);
  hovered.value = Math.min(props.buckets.length - 1, Math.max(0, index));
};
const tip = computed(() => {
  if (hovered.value === null) return null;
  const bucket = props.buckets[hovered.value]!;
  const left = cx(hovered.value);
  return { bucket, left, flip: left > width.value * 0.6 };
});
const summary = computed(() =>
  fill(t.value.summary, {
    income: formatNumber(props.buckets.reduce((s, b) => s + b.income, 0)),
    expense: formatNumber(props.buckets.reduce((s, b) => s + b.expense, 0)),
  }),
);
</script>

<template>
  <div ref="box" class="relative">
    <svg
      :width="width"
      :height="H + AXIS_H"
      :viewBox="`0 0 ${width} ${H + AXIS_H}`"
      class="block max-w-full touch-none select-none"
      role="img"
      :aria-label="summary"
      @pointermove="onMove"
      @pointerleave="hovered = null"
    >
      <g v-for="tick in ticks" :key="tick">
        <line :x1="PAD_L" :x2="width - PAD_R" :y1="mid - scale(tick)" :y2="mid - scale(tick)" stroke="var(--ui-border)" />
        <line :x1="PAD_L" :x2="width - PAD_R" :y1="mid + scale(tick)" :y2="mid + scale(tick)" stroke="var(--ui-border)" />
        <text :x="PAD_L - 8" :y="mid - scale(tick) + 4" text-anchor="end" font-size="12" fill="var(--ui-text-muted)" class="tabular-nums">+{{ formatNumber(tick) }}</text>
        <text :x="PAD_L - 8" :y="mid + scale(tick) + 4" text-anchor="end" font-size="12" fill="var(--ui-text-muted)" class="tabular-nums">−{{ formatNumber(tick) }}</text>
      </g>
      <line :x1="PAD_L" :x2="width - PAD_R" :y1="mid" :y2="mid" stroke="var(--ui-border-accented)" />
      <g v-for="(bucket, index) in buckets" :key="bucket.start">
        <rect v-if="bucket.income > 0" :x="cx(index) - barWidth / 2" :y="mid - scale(bucket.income)" :width="barWidth" :height="scale(bucket.income)" rx="2" fill="var(--ui-success)" opacity="0.85" />
        <rect v-if="bucket.expense > 0" :x="cx(index) - barWidth / 2" :y="mid" :width="barWidth" :height="scale(bucket.expense)" rx="2" fill="var(--ui-error)" opacity="0.85" />
      </g>
      <text v-for="item in axis" :key="item.index" :x="cx(item.index)" :y="H + AXIS_H - 4" text-anchor="middle" font-size="12" fill="var(--ui-text-muted)">{{ item.text }}</text>
      <rect v-if="tip" :x="tip.left - slot / 2" y="0" :width="slot" :height="H" fill="var(--ui-text-muted)" opacity="0.1" />
    </svg>
    <div
      v-if="tip"
      class="pointer-events-none absolute top-2 z-10 w-52 rounded-md border border-default bg-elevated p-2 text-sm shadow-lg"
      :style="tip.flip ? { right: `${width - tip.left + 12}px` } : { left: `${tip.left + 12}px` }"
    >
      <div class="font-medium text-highlighted">{{ label(tip.bucket.start) }}</div>
      <div class="flex justify-between tabular-nums"><span class="text-muted">{{ t.incomeTip }}</span><span class="text-success">+{{ formatNumber(tip.bucket.income) }}</span></div>
      <div class="flex justify-between tabular-nums"><span class="text-muted">{{ t.expenseTip }}</span><span class="text-error">−{{ formatNumber(tip.bucket.expense) }}</span></div>
      <div class="text-muted">{{ fill(t.operationsTip, { n: tip.bucket.count }) }}</div>
    </div>
  </div>
</template>
