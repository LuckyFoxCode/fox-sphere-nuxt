<script setup lang="ts">
import type { ExtViewerHero } from '../../../shared/extension';
import { heroThumbSrc } from '../api';
import { fill, formatNumber, type ExtLocale, type ExtMessages } from '../i18n';
import ExtIcon from './ExtIcon.vue';
import HeroPortrait from './HeroPortrait.vue';

defineProps<{
  activeHero: ExtViewerHero | null;
  coins: number | null;
  isLinked: boolean;
  busy: boolean;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  buyFruit: [heroId: string];
  shareId: [];
}>();
</script>

<template>
  <div class="fruit-card fox-glass-row">
    <div class="fruit-left">
      <HeroPortrait
        :src="activeHero ? heroThumbSrc(activeHero.skin) : null"
        :alt="activeHero?.name ?? ''"
        :size="44"
        class="fruit-avatar"
      >
        <ExtIcon name="fruit" class="fruit-fallback-icon" />
      </HeroPortrait>

      <div class="fruit-copy">
        <div class="fruit-title-row">
          <ExtIcon name="fruit" class="fruit-tiny-icon" />
          <strong>{{ t.shop.fruitTitle }}</strong>
          <span v-if="activeHero" class="fruit-hero-name">{{ activeHero.name }}</span>
        </div>
        <div class="fruit-sub">
          <template v-if="activeHero">
            <span v-if="activeHero.fruitPrice !== null" class="fox-mono">
              {{ fill(t.shop.fruitSub, { from: activeHero.level, to: activeHero.level + 1 }) }}
            </span>
            <span v-else>{{ t.shop.fruitMax }}</span>
          </template>
          <template v-else>
            {{ t.shop.fruitNeedShare }}
          </template>
        </div>
      </div>
    </div>

    <div class="fruit-right">
      <button
        v-if="!isLinked || coins === null"
        type="button"
        class="fox-btn fox-btn--brass fox-btn--sm"
        @click="emit('shareId')"
      >
        {{ t.shareBanner.cta }}
      </button>
      <span v-else-if="!activeHero || activeHero.fruitPrice === null" class="fox-badge fox-badge--teal">
        {{ t.shop.fruitMax }}
      </span>
      <button
        v-else
        type="button"
        class="fox-btn fox-btn--brass fox-btn--sm"
        :disabled="busy || coins < activeHero.fruitPrice"
        @click="emit('buyFruit', activeHero.heroId)"
      >
        <ExtIcon name="coin" class="btn-icon" />
        <span class="fox-mono">
          {{ fill(t.shop.fruitBuy, { price: formatNumber(activeHero.fruitPrice, locale) }) }}
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.fruit-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 12px;
  border-color: rgba(235, 204, 148, 0.28);
}

.fruit-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.fruit-avatar {
  border-color: rgba(235, 204, 148, 0.4);
  background: rgba(8, 10, 16, 0.78);
}

.fruit-fallback-icon {
  width: 20px;
  height: 20px;
  color: var(--glass-brass-soft);
}

.fruit-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.fruit-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--glass-ink);
  flex-wrap: wrap;
}

.fruit-tiny-icon {
  width: 14px;
  height: 14px;
  color: var(--glass-brass);
  flex-shrink: 0;
}

.fruit-hero-name {
  color: var(--glass-brass-text);
  font-weight: 600;
}

.fruit-sub {
  font-size: 11px;
  color: var(--glass-muted);
}

.fruit-right {
  flex-shrink: 0;
}
</style>
