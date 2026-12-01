<script setup lang="ts">
// График баланса зрителя по истории операций: ступенчатая линия, под ней столбики прихода и расхода.
// Рисуется чистым SVG без библиотек. Подсказка по наведению показывает ближайшую операцию.
import { COIN_REASONS, type AdminCoinRecordWithBalance } from '#shared/viewers';

const props = defineProps<{
  // Операции периода, от новых к старым
  records: readonly AdminCoinRecordWithBalance[];
  // Баланс до первой операции периода
  startBalance: number;
  // Границы времени по оси X, мс
  from: number;
  to: number;
}>();

const W = 760;
const LINE_H = 180;
const BAR_H = 44;
const PAD_X = 6;
const PAD_Y = 12;

const ordered = computed(() => [...props.records].reverse());
const times = computed(() => ordered.value.map((record) => new Date(record.createdAt).getTime()));

const x = (time: number): number => PAD_X + ((time - props.from) / Math.max(props.to - props.from, 1)) * (W - 2 * PAD_X);

const range = computed(() => {
  const values = [props.startBalance, ...ordered.value.map((record) => record.balanceAfter)];
  const min = Math.min(...values);
  const max = Math.max(...values);
  // Плоская линия получает запас, иначе деление на ноль
  return { min, max, span: Math.max(max - min, 1) };
});
const y = (balance: number): number => PAD_Y + (1 - (balance - range.value.min) / range.value.span) * (LINE_H - 2 * PAD_Y);

// Ступенька: баланс держится до следующей операции, потом скачок
const linePath = computed(() => {
  let path = `M${x(props.from).toFixed(1)} ${y(props.startBalance).toFixed(1)}`;
  let previous = props.startBalance;
  ordered.value.forEach((record, index) => {
    const px = x(times.value[index]!).toFixed(1);
    path += ` L${px} ${y(previous).toFixed(1)} L${px} ${y(record.balanceAfter).toFixed(1)}`;
    previous = record.balanceAfter;
  });
  return `${path} L${x(props.to).toFixed(1)} ${y(previous).toFixed(1)}`;
});
const areaPath = computed(() => `${linePath.value} L${x(props.to).toFixed(1)} ${LINE_H} L${x(props.from).toFixed(1)} ${LINE_H} Z`);

const maxAmount = computed(() => Math.max(1, ...ordered.value.map((record) => Math.abs(record.amount))));
const bars = computed(() =>
  ordered.value.map((record, index) => {
    const height = Math.max(3, (Math.abs(record.amount) / maxAmount.value) * (BAR_H - 4));
    return { id: record.id, x: x(times.value[index]!) - 1.5, height, positive: record.amount > 0 };
  }),
);

// Подсказка: ближайшая к курсору операция
const hovered = ref<number | null>(null);
const onMove = (event: PointerEvent) => {
  const box = (event.currentTarget as SVGElement).getBoundingClientRect();
  const px = ((event.clientX - box.left) / box.width) * W;
  let best: number | null = null;
  let bestDistance = Infinity;
  times.value.forEach((time, index) => {
    const distance = Math.abs(x(time) - px);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  hovered.value = best;
};
const tip = computed(() => {
  if (hovered.value === null) return null;
  const record = ordered.value[hovered.value]!;
  const left = (x(times.value[hovered.value]!) / W) * 100;
  return { record, left, flip: left > 62 };
});

const summary = computed(
  () => `Баланс зрителя: от ${formatNumber(props.startBalance)} до ${formatNumber(ordered.value.at(-1)?.balanceAfter ?? props.startBalance)}, операций: ${ordered.value.length}`,
);
</script>

<template>
  <div class="flex flex-col gap-2">
    <p v-if="!ordered.length" class="py-10 text-center text-sm text-muted">За выбранный период операций нет.</p>
    <div v-else class="relative">
      <svg
        :viewBox="`0 0 ${W} ${LINE_H + BAR_H + 6}`"
        class="block h-auto w-full touch-none"
        role="img"
        :aria-label="summary"
        @pointermove="onMove"
        @pointerleave="hovered = null"
      >
        <defs>
          <linearGradient id="coin-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--ui-primary)" stop-opacity="0.32" />
            <stop offset="1" stop-color="var(--ui-primary)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <g stroke="var(--ui-border)" stroke-width="1">
          <line v-for="n in 3" :key="n" x1="0" :x2="W" :y1="(LINE_H / 4) * n" :y2="(LINE_H / 4) * n" />
        </g>
        <path :d="areaPath" fill="url(#coin-area)" />
        <path :d="linePath" fill="none" stroke="var(--ui-primary)" stroke-width="2.5" stroke-linejoin="round" />
        <rect
          v-for="bar in bars"
          :key="bar.id"
          :x="bar.x"
          :y="LINE_H + 6"
          width="3"
          :height="bar.height"
          :fill="bar.positive ? 'var(--ui-success)' : 'var(--ui-error)'"
          opacity="0.85"
        />
        <template v-if="tip">
          <line
            :x1="x(times[hovered!]!)"
            :x2="x(times[hovered!]!)"
            y1="0"
            :y2="LINE_H + BAR_H + 6"
            stroke="var(--ui-text-muted)"
            stroke-dasharray="3 3"
          />
          <circle :cx="x(times[hovered!]!)" :cy="y(tip.record.balanceAfter)" r="4.5" fill="var(--ui-primary)" stroke="var(--ui-bg)" stroke-width="2" />
        </template>
        <text x="4" y="11" class="fill-current text-[11px] text-muted [paint-order:stroke]" stroke="var(--ui-bg)" stroke-width="3">{{ formatNumber(range.max) }}</text>
        <text x="4" :y="LINE_H - 4" class="fill-current text-[11px] text-muted [paint-order:stroke]" stroke="var(--ui-bg)" stroke-width="3">{{ formatNumber(range.min) }}</text>
      </svg>
      <div
        v-if="tip"
        class="pointer-events-none absolute top-2 z-10 w-52 rounded-md border border-default bg-elevated p-2 text-sm shadow-lg"
        :style="tip.flip ? { right: `${100 - tip.left + 1}%` } : { left: `${tip.left + 1}%` }"
      >
        <div class="text-muted">{{ formatShortDate(tip.record.createdAt) }}</div>
        <div class="font-medium text-highlighted">{{ COIN_REASONS[tip.record.reason] ?? tip.record.reason }}</div>
        <div class="font-semibold tabular-nums" :class="tip.record.amount < 0 ? 'text-error' : 'text-success'">
          {{ tip.record.amount > 0 ? '+' : '−' }}{{ formatNumber(Math.abs(tip.record.amount)) }}
        </div>
        <div class="text-muted tabular-nums">Баланс после: {{ formatNumber(tip.record.balanceAfter) }}</div>
      </div>
    </div>
    <div v-if="ordered.length" class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
      <span class="flex items-center gap-1.5"><span class="h-0.5 w-4 bg-primary" /> баланс</span>
      <span class="flex items-center gap-1.5"><span class="h-3 w-1 bg-success" /> приход</span>
      <span class="flex items-center gap-1.5"><span class="h-3 w-1 bg-error" /> расход</span>
      <span class="sm:ml-auto">Баланс восстановлен по истории операций</span>
    </div>
  </div>
</template>
