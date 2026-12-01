<script setup lang="ts">
// График баланса зрителя. Операции складываются в отрезки времени (час, день, неделя — по длине периода),
// поэтому серия сделок подряд не рисует иглу: линия идёт по балансу на конец отрезка, а под ней
// расходящиеся столбики прихода (вверх) и расхода (вниз). Чистый SVG без библиотек, ширина берётся из
// реального размера блока, чтобы линии и подписи не растягивались.
import { bucketCoins, type AdminCoinRecordWithBalance, type CoinBucket } from '#shared/viewers';
import { fill, INTL_LOCALES, type SiteLocale } from '#shared/siteLocale';
import { siteText } from '#shared/siteText';

// locale — язык сайта для зрителей; админка не передаёт его и остаётся русской
const props = withDefaults(defineProps<{
  // Операции периода, от новых к старым
  records: readonly AdminCoinRecordWithBalance[];
  // Баланс до первой операции периода
  startBalance: number;
  // Границы времени по оси X, мс
  from: number;
  to: number;
  locale?: SiteLocale;
}>(), { locale: 'ru' });
const t = computed(() => siteText(props.locale).coins.chart);
const intl = computed(() => INTL_LOCALES[props.locale]);
const formatNumber = (value: number): string => new Intl.NumberFormat(intl.value).format(value);

const LINE_H = 190;
const BAR_H = 90;
const AXIS_H = 22;
const PAD_L = 52;
const PAD_R = 10;
const PAD_Y = 14;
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

const model = computed(() => bucketCoins([...props.records].reverse(), props.startBalance, props.from, props.to));
const buckets = computed(() => model.value.buckets);
const plotW = computed(() => width.value - PAD_L - PAD_R);
const slot = computed(() => plotW.value / buckets.value.length);
// Центр отрезка по X
const cx = (index: number): number => PAD_L + slot.value * (index + 0.5);

// Шкала баланса с «круглыми» делениями
const scale = computed(() => {
  const values = [props.startBalance, ...buckets.value.map((bucket) => bucket.balance)];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const rough = span / 3;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? 10 * pow);
  const lo = Math.floor(min / step) * step;
  const hi = Math.max(Math.ceil(max / step) * step, lo + step);
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(v);
  return { lo, hi, ticks };
});
const y = (balance: number): number => PAD_Y + (1 - (balance - scale.value.lo) / (scale.value.hi - scale.value.lo)) * (LINE_H - 2 * PAD_Y);

// Линия по точкам-концам отрезков; начинается с баланса до периода
const points = computed(() => buckets.value.map((bucket, index) => ({ x: cx(index), y: y(bucket.balance), bucket, index })));
const linePath = computed(() => {
  const start = `M${PAD_L} ${y(props.startBalance).toFixed(1)}`;
  return points.value.reduce((path, point) => `${path} L${point.x.toFixed(1)} ${point.y.toFixed(1)}`, start);
});
const areaPath = computed(() => {
  const last = points.value.at(-1);
  return last ? `${linePath.value} L${last.x.toFixed(1)} ${LINE_H} L${PAD_L} ${LINE_H} Z` : '';
});

// Столбики: нулевая линия посередине своей полосы
const barTop = LINE_H + 8;
const mid = barTop + BAR_H / 2;
const maxFlow = computed(() => Math.max(1, ...buckets.value.map((bucket) => Math.max(bucket.income, bucket.expense))));
const barWidth = computed(() => Math.min(28, Math.max(3, slot.value * 0.62)));
const bars = computed(() =>
  buckets.value.map((bucket, index) => ({
    index,
    x: cx(index) - barWidth.value / 2,
    up: (bucket.income / maxFlow.value) * (BAR_H / 2 - 4),
    down: (bucket.expense / maxFlow.value) * (BAR_H / 2 - 4),
  })),
);

// Подписи оси времени
const hourly = computed(() => model.value.size < DAY_MS);
const timeLabel = (time: number): string =>
  hourly.value
    ? new Date(time).toLocaleString(intl.value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : new Date(time).toLocaleDateString(intl.value, { day: 'numeric', month: 'short' });
const axisLabels = computed(() => {
  const every = Math.max(1, Math.ceil(buckets.value.length / Math.max(2, Math.floor(plotW.value / 90))));
  return buckets.value
    .map((bucket, index) => ({ index, text: timeLabel(bucket.start) }))
    .filter((label) => label.index % every === 0);
});

// Наведение: ближайший отрезок
const hovered = ref<number | null>(null);
const onMove = (event: PointerEvent) => {
  const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
  const index = Math.floor((event.clientX - rect.left - PAD_L) / slot.value);
  hovered.value = Math.min(buckets.value.length - 1, Math.max(0, index));
};
const tip = computed(() => {
  if (hovered.value === null) return null;
  const bucket: CoinBucket = buckets.value[hovered.value]!;
  const left = cx(hovered.value);
  return { bucket, left, flip: left > width.value * 0.6 };
});
const range = (bucket: CoinBucket): string =>
  hourly.value ? `${timeLabel(bucket.start)} — ${new Date(bucket.end).toLocaleTimeString(intl.value, { hour: '2-digit', minute: '2-digit' })}` : timeLabel(bucket.start);

const totalH = LINE_H + 8 + BAR_H + AXIS_H;
const summary = computed(() =>
  fill(t.value.summary, {
    from: formatNumber(props.startBalance),
    to: formatNumber(buckets.value.at(-1)?.balance ?? props.startBalance),
    n: props.records.length,
  }),
);
const segment = computed(() => {
  const siteEconomy = siteText(props.locale).economy.report;
  const size = model.value.size;
  return size < DAY_MS ? fill(siteEconomy.hours, { n: size / 3_600_000 }) : fill(siteEconomy.days, { n: size / DAY_MS });
});
</script>

<template>
  <div class="flex flex-col gap-2">
    <p v-if="!records.length" class="py-10 text-center text-sm text-muted">{{ t.noOperations }}</p>
    <div v-else ref="box" class="relative">
      <svg
        :width="width"
        :height="totalH"
        :viewBox="`0 0 ${width} ${totalH}`"
        class="block max-w-full touch-none select-none"
        role="img"
        :aria-label="summary"
        @pointermove="onMove"
        @pointerleave="hovered = null"
      >
        <defs>
          <linearGradient id="coin-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--ui-primary)" stop-opacity="0.28" />
            <stop offset="1" stop-color="var(--ui-primary)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <g v-for="tick in scale.ticks" :key="tick">
          <line :x1="PAD_L" :x2="width - PAD_R" :y1="y(tick)" :y2="y(tick)" stroke="var(--ui-border)" stroke-width="1" />
          <text :x="PAD_L - 8" :y="y(tick) + 4" text-anchor="end" font-size="12" fill="var(--ui-text-muted)" class="tabular-nums">{{ formatNumber(tick) }}</text>
        </g>
        <path :d="areaPath" fill="url(#coin-area)" />
        <path :d="linePath" fill="none" stroke="var(--ui-primary)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        <circle
          v-for="point in points.filter((p) => p.bucket.count > 0 && buckets.length <= 40)"
          :key="point.index"
          :cx="point.x"
          :cy="point.y"
          r="3"
          fill="var(--ui-primary)"
        />

        <line :x1="PAD_L" :x2="width - PAD_R" :y1="mid" :y2="mid" stroke="var(--ui-border-accented)" stroke-width="1" />
        <text :x="PAD_L - 8" :y="barTop + 10" text-anchor="end" font-size="11" fill="var(--ui-success)">{{ t.income }}</text>
        <text :x="PAD_L - 8" :y="barTop + BAR_H - 2" text-anchor="end" font-size="11" fill="var(--ui-error)">{{ t.expense }}</text>
        <g v-for="bar in bars" :key="bar.index">
          <rect v-if="bar.up > 0" :x="bar.x" :y="mid - bar.up" :width="barWidth" :height="bar.up" rx="2" fill="var(--ui-success)" opacity="0.85" />
          <rect v-if="bar.down > 0" :x="bar.x" :y="mid" :width="barWidth" :height="bar.down" rx="2" fill="var(--ui-error)" opacity="0.85" />
        </g>

        <text v-for="label in axisLabels" :key="label.index" :x="cx(label.index)" :y="totalH - 4" text-anchor="middle" font-size="12" fill="var(--ui-text-muted)">{{ label.text }}</text>

        <template v-if="tip">
          <rect :x="tip.left - slot / 2" :y="0" :width="slot" :height="LINE_H + 8 + BAR_H" fill="var(--ui-text-muted)" opacity="0.1" />
          <circle :cx="tip.left" :cy="y(tip.bucket.balance)" r="5" fill="var(--ui-primary)" stroke="var(--ui-bg)" stroke-width="2" />
        </template>
      </svg>
      <div
        v-if="tip"
        class="pointer-events-none absolute top-2 z-10 w-56 rounded-md border border-default bg-elevated p-2 text-sm shadow-lg"
        :style="tip.flip ? { right: `${width - tip.left + 12}px` } : { left: `${tip.left + 12}px` }"
      >
        <div class="font-medium text-highlighted">{{ range(tip.bucket) }}</div>
        <template v-if="tip.bucket.count">
          <div class="flex justify-between tabular-nums"><span class="text-muted">{{ t.incomeTip }}</span><span class="text-success">+{{ formatNumber(tip.bucket.income) }}</span></div>
          <div class="flex justify-between tabular-nums"><span class="text-muted">{{ t.expenseTip }}</span><span class="text-error">−{{ formatNumber(tip.bucket.expense) }}</span></div>
          <div class="text-muted">{{ fill(t.operationsTip, { n: tip.bucket.count }) }}</div>
        </template>
        <div v-else class="text-muted">{{ t.none }}</div>
        <div class="mt-1 border-t border-default pt-1 text-muted tabular-nums">{{ t.balance }}: <b class="text-highlighted">{{ formatNumber(tip.bucket.balance) }}</b></div>
      </div>
    </div>
    <div v-if="records.length" class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
      <span class="flex items-center gap-1.5"><span class="h-0.5 w-4 bg-primary" /> баланс на конец отрезка</span>
      <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-success" /> приход</span>
      <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-error" /> расход</span>
      <span class="sm:ml-auto">{{ fill(t.segment, { value: segment }) }}</span>
    </div>
  </div>
</template>
