<script setup lang="ts">
// Одно событие на стриме в теме Fox Glass: стеклянная карточка с латунной кромкой, слева эмблема с оттенком
// события (или арт достижения/пива/стрика), посередине заголовок и чипы, справа при необходимости число.
import type { Component } from 'vue';

const PAPER_ACCENT: Record<string, string> = {
  'bg-paper-amber': '#f0be6e',
  'bg-paper-blue': '#60a5fa',
  'bg-paper-cyan': '#2dd4bf',
  'bg-paper-purple': '#c084fc',
  'bg-paper-red': '#fb7185',
  'bg-paper-rose': '#f472b6',
};

const props = defineProps<{
  paper: string;
  /** Значок на плитке; не нужен, когда её занял арт */
  icon?: Component;
  /** Вид алерта: от него зависит анимация значка при входе */
  motion?: string;
  /** Арт достижения: занимает плитку целиком */
  media?: { src: string; alt: string };
  /** Флаг в углу («new tier») */
  tag?: string;
  label: string;
  title: string;
  detail?: string;
  stat?: { value: string; unit: string };
  chips?: string[];
}>();

const accentHex = computed(() => PAPER_ACCENT[props.paper] ?? '#f0be6e');

const emblemStyle = computed(() => ({
  background: `color-mix(in srgb, ${accentHex.value} 16%, rgba(15, 17, 24, 0.65))`,
  color: accentHex.value,
}));

const ariaLabel = computed(() =>
  [
    props.label,
    props.title,
    props.stat && `${props.stat.value} ${props.stat.unit}`,
    props.detail,
    ...(props.chips ?? []),
  ]
    .filter(Boolean)
    .join(' — '),
);
</script>

<template>
  <GlassFrame
    surface="strong"
    role="status"
    :aria-label="ariaLabel"
    class="flex w-[470px] items-center gap-4 rounded-2xl px-4 py-3.5"
  >
    <div
      class="plate relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-200/30"
      :class="[
        media ? 'plate-media fox-sheen size-28 p-1.5' : 'size-12',
        icon && motion ? `plate-${motion}` : '',
      ]"
      :style="emblemStyle"
    >
      <img v-if="media" :src="media.src" :alt="media.alt" class="plate-icon size-full object-contain" />
      <component :is="icon" v-else-if="icon" aria-hidden="true" class="plate-icon size-6" />
    </div>

    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2">
        <span
          class="text-[10px] leading-none font-bold tracking-[0.16em] uppercase"
          :style="{ color: accentHex }"
        >
          {{ label }}
        </span>
        <span
          v-if="tag"
          class="rounded bg-amber-200/18 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-[0.1em] text-glass-brass-text uppercase"
        >
          {{ tag }}
        </span>
        <span
          v-for="chip in chips"
          :key="chip"
          class="max-w-full truncate rounded bg-white/10 px-1.5 py-0.5 text-[10px] leading-none font-medium text-zinc-200"
        >
          {{ chip }}
        </span>
      </div>
      <div class="mt-0.5 truncate text-xl leading-tight font-bold tracking-tight text-white">
        {{ title }}
      </div>
      <div v-if="detail" class="mt-0.5 truncate text-xs leading-snug text-zinc-300/85">
        {{ detail }}
      </div>
    </div>

    <div
      v-if="stat"
      class="flex shrink-0 flex-col items-end border-l pl-4"
      style="border-color: var(--glass-divider)"
    >
      <span class="fox-mono text-3xl leading-none font-bold text-glass-brass-text">{{ stat.value }}</span>
      <span class="mt-1 text-[10px] leading-none font-semibold tracking-wider text-zinc-300/80 uppercase">
        {{ stat.unit }}
      </span>
    </div>
  </GlassFrame>
</template>
