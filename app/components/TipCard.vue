<script setup lang="ts">
// Одна карточка-подсказка Fox Glass (без backdrop-filter, только English).
// Общая для живого виджета `TipsWidget.vue` и превью-страницы `/dev/tips`.
import type { Component } from 'vue';
import type { OverlayTip, ResolvedCatalogEntry, TipIcon } from '#shared/tips';
import IconCoin from '~/components/icons/IconCoin.vue';
import IconFoxMark from '~/components/icons/IconFoxMark.vue';
import IconGift from '~/components/icons/IconGift.vue';
import IconStar from '~/components/icons/IconStar.vue';
import IconSword from '~/components/icons/IconSword.vue';
import IconTarget from '~/components/icons/IconTarget.vue';
import { buildHeroPortraitStyle } from '~/utils/heroPortrait';

const props = withDefaults(
  defineProps<{
    tip: OverlayTip;
    entry?: ResolvedCatalogEntry | null;
    value?: string | null;
    /** Длительность полоски обратного отсчёта в мс; 0 — статичная полная полоска (для превью) */
    durationMs?: number;
  }>(),
  {
    entry: null,
    value: null,
    durationMs: 0,
  },
);

const COMMAND_ICONS: Record<TipIcon, Component> = {
  tower: IconTarget,
  duel: IconSword,
  spin: IconStar,
  fish: IconGift,
  profile: IconFoxMark,
};

const heroPortraitStyle = computed(() =>
  props.tip.kind === 'catalog' && props.entry?.kind === 'hero'
    ? buildHeroPortraitStyle(props.entry.id)
    : undefined,
);

const ariaLabel = computed(() => {
  if (props.tip.kind === 'command') return `${props.tip.eyebrow}: ${props.tip.command} — ${props.tip.title}`;
  if (props.tip.kind === 'catalog' && props.entry) return `${props.tip.eyebrow}: ${props.entry.name} — ${props.entry.detail}`;
  if (props.tip.kind === 'live' && props.value) return `${props.tip.eyebrow}: ${props.value} ${props.tip.label}`;
  if (props.tip.kind === 'site') return `${props.tip.eyebrow}: ${props.tip.command} — ${props.tip.title}`;
  return props.tip.eyebrow;
});
</script>

<template>
  <GlassFrame
    role="status"
    aria-live="polite"
    aria-atomic="true"
    :aria-label="ariaLabel"
    class="flex w-full items-center gap-3.5 overflow-hidden rounded-2xl px-4 pt-3 pb-3.5"
  >
    <!-- Визуальный слот слева -->
    <div
      class="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-200/25"
      :class="
        tip.kind === 'catalog'
          ? 'size-20 bg-[radial-gradient(circle_at_50%_45%,rgba(230,181,102,0.22),rgba(12,14,20,0.88)_72%)]'
          : 'size-13 bg-zinc-950/65'
      "
    >
      <component
        :is="COMMAND_ICONS[tip.icon]"
        v-if="tip.kind === 'command'"
        aria-hidden="true"
        class="size-6 text-glass-brass"
      />

      <img
        v-else-if="tip.kind === 'catalog' && entry?.kind === 'boss' && entry.imageSrc"
        :src="entry.imageSrc"
        :alt="entry.name"
        width="210"
        height="180"
        decoding="async"
        class="size-full scale-[1.55] object-contain"
      />

      <div
        v-else-if="tip.kind === 'catalog' && entry?.kind === 'hero'"
        role="img"
        :aria-label="entry.name"
        class="size-full translate-y-[4%] scale-[1.65]"
        :style="heroPortraitStyle"
      />

      <IconCoin
        v-else-if="tip.kind === 'live' && tip.metric === 'circulation'"
        aria-hidden="true"
        class="size-6 text-glass-brass"
      />

      <IconStar
        v-else-if="tip.kind === 'live'"
        aria-hidden="true"
        class="size-6 text-glass-brass"
      />

      <IconFoxMark
        v-else
        aria-hidden="true"
        class="size-6 text-glass-brass"
      />
    </div>

    <!-- Контент справа -->
    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="text-[10px] leading-none font-bold tracking-[0.16em] text-glass-brass-soft/90 uppercase">
        {{ tip.eyebrow }}
      </span>

      <!-- Шаблон 1: command -->
      <template v-if="tip.kind === 'command'">
        <div class="flex items-center justify-between gap-2 pt-0.5">
          <span class="truncate text-sm leading-tight font-bold text-white">
            {{ tip.title }}
          </span>
          <span
            class="fox-glass-pill font-mono-hud shrink-0 rounded-md px-2 py-0.5 text-[11px] leading-none font-bold text-glass-brass-text"
          >
            {{ tip.command }}
          </span>
        </div>
        <p class="truncate text-xs leading-snug text-zinc-300/85">
          {{ tip.subtitle }}
        </p>
      </template>

      <!-- Шаблон 2: catalog (hero / boss) -->
      <template v-else-if="tip.kind === 'catalog' && entry">
        <span class="truncate pt-0.5 text-base leading-tight font-bold text-white">
          {{ entry.name }}
        </span>
        <p class="truncate text-[13px] leading-snug text-zinc-300/90">
          {{ entry.detail }}
        </p>
      </template>

      <!-- Шаблон 3: live -->
      <template v-else-if="tip.kind === 'live'">
        <div class="flex items-baseline gap-2 pt-0.5">
          <span class="fox-mono text-xl leading-none font-bold text-glass-brass-text tabular-nums">
            {{ value ?? '—' }}
          </span>
          <span class="truncate text-xs leading-none font-semibold text-zinc-200/90">
            {{ tip.label }}
          </span>
        </div>
        <p class="truncate text-xs leading-snug text-zinc-300/85">
          {{ tip.subtitle }}
        </p>
      </template>

      <!-- Шаблон 4: site -->
      <template v-else-if="tip.kind === 'site'">
        <div class="flex items-center justify-between gap-2 pt-0.5">
          <span class="truncate text-sm leading-tight font-bold text-white">
            {{ tip.title }}
          </span>
          <span
            class="fox-glass-pill font-mono-hud shrink-0 rounded-md px-2 py-0.5 text-[11px] leading-none font-bold text-glass-brass-text"
          >
            {{ tip.command }}
          </span>
        </div>
        <p class="truncate text-xs leading-snug text-zinc-300/85">
          {{ tip.subtitle }}
        </p>
      </template>
    </div>

    <!-- Тонкая полоска оставшегося времени -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
      <div
        class="fox-xp-bar h-full w-full origin-left"
        :class="durationMs > 0 ? 'tip-countdown-bar' : ''"
        :style="durationMs > 0 ? { animationDuration: `${durationMs}ms` } : undefined"
      />
    </div>
  </GlassFrame>
</template>

<style scoped>
@keyframes tip-countdown {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

.tip-countdown-bar {
  animation-name: tip-countdown;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

@media (prefers-reduced-motion: reduce) {
  .tip-countdown-bar {
    animation: none;
  }
}
</style>
