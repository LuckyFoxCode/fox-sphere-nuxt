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
        :size="48"
        class="fruit-avatar"
      >
        <ExtIcon name="fruit" class="fruit-fallback-icon" />
      </HeroPortrait>

      <div class="fruit-copy">
        <div class="fruit-title-row">
          <ExtIcon name="fruit" class="fruit-tiny-icon" />
          <strong>{{ t.shop.fruitTitle }}</strong>
          <template v-if="activeHero">
            <span class="fruit-sep" aria-hidden="true">·</span>
            <span class="fruit-hero-name">{{ activeHero.name }}</span>
          </template>
        </div>
        <div class="fruit-sub">
          <template v-if="activeHero">
            <span v-if="activeHero.fruitPrice !== null" class="fox-mono">
              {{ fill(t.shop.fruitSub, { from: activeHero.level, to: activeHero.level + 1 }) }}
            </span>
            <span v-else class="fox-mono">
              {{ fill(t.heroes.levelLabel, { lvl: activeHero.level }) }}
            </span>
          </template>
          <template v-else>
            {{ isLinked && coins !== null ? t.heroes.emptyTitle : t.shop.fruitNeedShare }}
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
      <span v-else-if="activeHero && activeHero.fruitPrice === null" class="fox-badge fox-badge--teal">
        {{ t.shop.fruitMax }}
      </span>
      <button
        v-else-if="activeHero && activeHero.fruitPrice !== null"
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
  gap: 14px;
  padding: 12px 15px;
  border-radius: 13px;
  border-color: rgba(235, 204, 148, 0.32);
  background: linear-gradient(180deg, rgba(28, 30, 42, 0.94) 0%, rgba(15, 17, 25, 0.96) 100%);
}

.fruit-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.fruit-avatar {
  border-color: rgba(235, 204, 148, 0.4);
  background: rgba(8, 10, 16, 0.78);
}

.fruit-fallback-icon {
  width: 22px;
  height: 22px;
  color: var(--glass-brass-soft);
}

.fruit-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.fruit-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: var(--fs-base);
  color: var(--glass-ink);
  flex-wrap: wrap;
}

.fruit-tiny-icon {
  width: 15px;
  height: 15px;
  color: var(--glass-brass);
  flex-shrink: 0;
}

.fruit-sep {
  color: var(--glass-subtle);
}

.fruit-hero-name {
  color: var(--glass-brass-text);
  font-weight: 600;
}

.fruit-sub {
  font-size: var(--fs-sm);
  color: var(--glass-muted);
  line-height: 1.3;
}

.fruit-right {
  flex-shrink: 0;
}

.fruit-right .fox-badge {
  padding: 5px 11px;
  font-size: var(--fs-xs);
}
</style>
