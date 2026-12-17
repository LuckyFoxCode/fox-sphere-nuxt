<script setup lang="ts">
// График динамики фолловеров: сверху линия общего числа («было → стало»), снизу столбики прихода (+) и отписок (−).
// Чистый SVG без библиотек, ширина подстраивается под контейнер.
import type { FollowerChartBucket } from '#shared/followers';

const props = withDefaults(
  defineProps<{
    buckets: readonly FollowerChartBucket[];
    startTotal: number;
    bucketDays: number;
    selectedIndex?: number | null;
  }>(),
  { selectedIndex: null },
);

const emit = defineEmits<{ select: [index: number] }>();

const LINE_H = 190;
const BAR_H = 90;
const AXIS_H = 22;
const PAD_L = 52;
const PAD_R = 10;
const PAD_Y = 14;

const box = useTemplateRef<HTMLElement>('box');
const width = ref(760);
onMounted(() => {
  if (!box.value) return;
  width.value = Math.max(300, box.value.clientWidth);
  const observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = Math.max(300, Math.round(entry.contentRect.width));
  });
  observer.observe(box.value);
  onBeforeUnmount(() => observer.disconnect());
});

const plotW = computed(() => width.value - PAD_L - PAD_R);
const slot = computed(() => (props.buckets.length ? plotW.value / props.buckets.length : plotW.value));
const cx = (index: number): number => PAD_L + slot.value * (index + 0.5);

// Шкала общего числа фолловеров с круглыми делениями
const scale = computed(() => {
  const values = [props.startTotal, ...props.buckets.map((bucket) => bucket.total)];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const rough = span / 3;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? 10 * pow;
  const lo = Math.max(0, Math.floor(min / step) * step);
  const hi = Math.max(Math.ceil(max / step) * step, lo + step);
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v));
  return { lo, hi, ticks };
});

const y = (total: number): number =>
  PAD_Y + (1 - (total - scale.value.lo) / (scale.value.hi - scale.value.lo)) * (LINE_H - 2 * PAD_Y);

const points = computed(() =>
  props.buckets.map((bucket, index) => ({ x: cx(index), y: y(bucket.total), bucket, index })),
);
const linePath = computed(() => {
  const start = `M${PAD_L} ${y(props.startTotal).toFixed(1)}`;
  return points.value.reduce((path, point) => `${path} L${point.x.toFixed(1)} ${point.y.toFixed(1)}`, start);
});
const areaPath = computed(() => {
  const last = points.value.at(-1);
  return last ? `${linePath.value} L${last.x.toFixed(1)} ${LINE_H} L${PAD_L} ${LINE_H} Z` : '';
});

// Столбики прихода (вверх) и отписок (вниз)
const barTop = LINE_H + 8;
const mid = barTop + BAR_H / 2;
const maxFlow = computed(() => Math.max(1, ...props.buckets.map((bucket) => Math.max(bucket.gained, bucket.lost))));
const barWidth = computed(() => Math.min(28, Math.max(3, slot.value * 0.62)));
const bars = computed(() =>
  props.buckets.map((bucket, index) => ({
    index,
    x: cx(index) - barWidth.value / 2,
    up: (bucket.gained / maxFlow.value) * (BAR_H / 2 - 4),
    down: (bucket.lost / maxFlow.value) * (BAR_H / 2 - 4),
  })),
);

const DAY_FMT = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const DAY_YEAR_FMT = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
const formatDay = (day: string, withYear = false): string =>
  (withYear ? DAY_YEAR_FMT : DAY_FMT).format(new Date(`${day}T00:00:00.000Z`));

const spansMultipleYears = computed(() => {
  const first = props.buckets[0]?.startDay.slice(0, 4);
  const last = props.buckets.at(-1)?.endDay.slice(0, 4);
  return Boolean(first && last && first !== last);
});

const axisLabels = computed(() => {
  const every = Math.max(1, Math.ceil(props.buckets.length / Math.max(2, Math.floor(plotW.value / 88))));
  return props.buckets
    .map((bucket, index) => ({ index, text: formatDay(bucket.startDay, spansMultipleYears.value) }))
    .filter((label) => label.index % every === 0);
});

const hovered = ref<number | null>(null);
const indexFromEvent = (event: MouseEvent): number | null => {
  if (!props.buckets.length) return null;
  const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
  const index = Math.floor((event.clientX - rect.left - PAD_L) / slot.value);
  return Math.min(props.buckets.length - 1, Math.max(0, index));
};
const onMove = (event: PointerEvent) => {
  hovered.value = indexFromEvent(event);
};
const onClick = (event: MouseEvent) => {
  const index = indexFromEvent(event);
  if (index !== null) emit('select', index);
};

const selectedBucket = computed(() =>
  props.selectedIndex !== null && props.selectedIndex >= 0 && props.selectedIndex < props.buckets.length
    ? { index: props.selectedIndex, bucket: props.buckets[props.selectedIndex]!, left: cx(props.selectedIndex) }
    : null,
);

const tip = computed(() => {
  if (hovered.value === null) return null;
  const bucket = props.buckets[hovered.value];
  if (!bucket) return null;
  const left = cx(hovered.value);
  return { bucket, left, flip: left > width.value * 0.58 };
});

const rangeLabel = (bucket: FollowerChartBucket): string =>
  bucket.startDay === bucket.endDay
    ? formatDay(bucket.startDay, spansMultipleYears.value)
    : `${formatDay(bucket.startDay, spansMultipleYears.value)} — ${formatDay(bucket.endDay, spansMultipleYears.value)}`;

const totalH = LINE_H + 8 + BAR_H + AXIS_H;
const summary = computed(() => {
  const end = props.buckets.at(-1)?.total ?? props.startTotal;
  return `Фолловеры: было ${formatNumber(props.startTotal)}, стало ${formatNumber(end)}`;
});
</script>

<template>
  <div class="flex flex-col gap-2">
    <p v-if="!buckets.length" class="py-10 text-center text-sm text-muted">Данных для графика пока нет.</p>
    <div v-else ref="box" class="relative">
      <svg
        :width="width"
        :height="totalH"
        :viewBox="`0 0 ${width} ${totalH}`"
        class="block max-w-full cursor-pointer touch-none select-none"
        role="img"
        :aria-label="summary"
        @pointermove="onMove"
        @pointerleave="hovered = null"
        @click="onClick"
      >
        <defs>
          <linearGradient id="follower-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--ui-primary)" stop-opacity="0.28" />
            <stop offset="1" stop-color="var(--ui-primary)" stop-opacity="0" />
          </linearGradient>
        </defs>

        <g v-for="tick in scale.ticks" :key="tick">
          <line :x1="PAD_L" :x2="width - PAD_R" :y1="y(tick)" :y2="y(tick)" stroke="var(--ui-border)" stroke-width="1" />
          <text :x="PAD_L - 8" :y="y(tick) + 4" text-anchor="end" font-size="12" fill="var(--ui-text-muted)" class="tabular-nums">
            {{ formatNumber(tick) }}
          </text>
        </g>

        <path :d="areaPath" fill="url(#follower-area)" />
        <path :d="linePath" fill="none" stroke="var(--ui-primary)" stroke-width="2" stroke-linejoin="round" />

        <line :x1="PAD_L" :x2="width - PAD_R" :y1="mid" :y2="mid" stroke="var(--ui-border-accented)" stroke-width="1" />
        <g v-for="bar in bars" :key="bar.index">
          <rect
            v-if="bar.up > 0"
            :x="bar.x"
            :y="mid - bar.up"
            :width="barWidth"
            :height="bar.up"
            rx="2"
            fill="var(--ui-success)"
            opacity="0.85"
          />
          <rect
            v-if="bar.down > 0"
            :x="bar.x"
            :y="mid"
            :width="barWidth"
            :height="bar.down"
            rx="2"
            fill="var(--ui-error)"
            opacity="0.85"
          />
        </g>

        <text
          v-for="label in axisLabels"
          :key="label.index"
          :x="cx(label.index)"
          :y="totalH - 4"
          text-anchor="middle"
          font-size="12"
          fill="var(--ui-text-muted)"
        >
          {{ label.text }}
        </text>

        <g v-if="selectedBucket">
          <rect
            :x="selectedBucket.left - slot / 2"
            y="0"
            :width="slot"
            :height="LINE_H + 8 + BAR_H"
            fill="var(--ui-primary)"
            opacity="0.14"
          />
          <circle
            :cx="selectedBucket.left"
            :cy="y(selectedBucket.bucket.total)"
            r="5"
            fill="var(--ui-primary)"
            stroke="var(--ui-bg)"
            stroke-width="2"
          />
        </g>

        <g v-if="tip">
          <rect :x="tip.left - slot / 2" y="0" :width="slot" :height="LINE_H + 8 + BAR_H" fill="var(--ui-text-muted)" opacity="0.1" />
          <circle :cx="tip.left" :cy="y(tip.bucket.total)" r="4" fill="var(--ui-primary)" stroke="var(--ui-bg)" stroke-width="2" />
        </g>
      </svg>

      <div
        v-if="tip"
        class="pointer-events-none absolute top-2 z-10 w-52 rounded-md border border-default bg-elevated p-2.5 text-sm shadow-lg"
        :style="tip.flip ? { right: `${width - tip.left + 12}px` } : { left: `${tip.left + 12}px` }"
      >
        <div class="font-medium text-highlighted">{{ rangeLabel(tip.bucket) }}</div>
        <div class="mt-1 flex justify-between tabular-nums">
          <span class="text-muted">Всего</span>
          <span class="font-semibold text-primary">{{ formatNumber(tip.bucket.total) }}</span>
        </div>
        <div class="flex justify-between tabular-nums">
          <span class="text-muted">Пришло</span>
          <span :class="tip.bucket.gained > 0 ? 'text-success' : 'text-muted'">
            {{ tip.bucket.gained > 0 ? `+${formatNumber(tip.bucket.gained)}` : '0' }}
          </span>
        </div>
        <div class="flex justify-between tabular-nums">
          <span class="text-muted">Ушло</span>
          <span :class="tip.bucket.lost > 0 ? 'text-error' : 'text-muted'">
            {{ tip.bucket.lost > 0 ? `−${formatNumber(tip.bucket.lost)}` : '0' }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="buckets.length" class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-block h-0.5 w-3 bg-primary" />
        Всего фолловеров
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-block size-2.5 rounded-xs bg-success/85" />
        Подписки
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-block size-2.5 rounded-xs bg-error/85" />
        Отписки
      </span>
      <span class="ml-auto">
        <template v-if="bucketDays > 1">Шаг: {{ bucketDays }} дн. · </template>
        Нажмите на столбик, чтобы увидеть ники
      </span>
    </div>
  </div>
</template>
