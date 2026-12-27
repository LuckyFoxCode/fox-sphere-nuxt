<script setup lang="ts">
import type { ExtCatalogHero } from '../../../shared/extension';
import type { HeroStats } from '../../../shared/heroes';
import { heroThumbSrc } from '../api';
import { fill, formatNumber, type ExtLocale, type ExtMessages } from '../i18n';
import ExtIcon from './ExtIcon.vue';
import HeroPortrait from './HeroPortrait.vue';
import StatBarGrid from './StatBarGrid.vue';

export type ShopCardState = 'equipped' | 'owned' | 'free' | 'affordable' | 'locked' | 'guest';

defineProps<{
  hero: ExtCatalogHero;
  state: ShopCardState;
  shortfall: number;
  maxStats: HeroStats;
  passiveHint: string;
  confirming: boolean;
  busy: boolean;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  action: [];
  confirm: [];
  cancel: [];
}>();
</script>

<template>
  <article
    class="hero-card fox-glass-row"
    :class="[`is-${state}`, { 'is-confirming': confirming }]"
  >
    <div class="card-head">
      <HeroPortrait
        :src="heroThumbSrc(hero.id)"
        :alt="hero.name"
        :size="56"
        :highlighted="state === 'equipped'"
        lazy
      />
      <div class="card-meta">
        <h3 class="hero-name">{{ hero.name }}</h3>
        <p v-if="passiveHint" class="passive-line">
          <span class="passive-prefix">{{ t.shop.passiveLabel }}:</span> {{ passiveHint }}
        </p>
      </div>
    </div>

    <div class="hero-badges card-badges">
      <span class="fox-badge">{{ t.roles[hero.role] }}</span>
      <span v-if="hero.evolutions.length" class="fox-badge fox-badge--brass">
        {{ t.shop.evolutionBadge }}
      </span>
      <span v-else-if="hero.canAscend" class="fox-badge fox-badge--brass">
        {{ t.shop.ascendBadge }}
      </span>
    </div>

    <StatBarGrid :stats="hero.baseStats" :max-stats="maxStats" />

    <div class="card-footer">
      <template v-if="confirming">
        <div class="confirm-row">
          <button
            type="button"
            class="fox-btn fox-btn--brass fox-btn--sm confirm-yes"
            :disabled="busy"
            @click="emit('confirm')"
          >
            {{ fill(t.shop.confirm, { price: formatNumber(hero.price, locale) }) }}
          </button>
          <button
            type="button"
            class="fox-btn fox-btn--ghost fox-btn--sm"
            :disabled="busy"
            @click="emit('cancel')"
          >
            {{ t.shop.cancel }}
          </button>
        </div>
      </template>

      <template v-else-if="state === 'equipped' || state === 'owned'">
        <div class="state-pill" :class="state === 'equipped' ? 'is-equipped' : 'is-owned'">
          <ExtIcon name="check" class="btn-icon" />
          {{ t.shop.owned }}
        </div>
      </template>

      <template v-else-if="state === 'locked'">
        <div class="locked-wrap">
          <div class="price-chip is-locked">
            <ExtIcon name="coin" class="btn-icon" />
            <span class="fox-mono">{{ formatNumber(hero.price, locale) }}</span>
          </div>
          <span class="shortfall-text fox-mono">
            {{ fill(t.shop.needMore, { n: formatNumber(shortfall, locale) }) }}
          </span>
        </div>
      </template>

      <template v-else>
        <button
          type="button"
          class="fox-btn fox-btn--brass fox-btn--sm w-full"
          :disabled="busy"
          @click="emit('action')"
        >
          <template v-if="hero.price === 0">
            {{ t.shop.free }}
          </template>
          <template v-else>
            <ExtIcon name="coin" class="btn-icon" />
            <span class="fox-mono">
              {{ fill(t.shop.buy, { price: formatNumber(hero.price, locale) }) }}
            </span>
          </template>
        </button>
      </template>
    </div>
  </article>
</template>

<style scoped>
.hero-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 13px 14px;
  border-radius: 13px;
  transition: border-color 160ms var(--glass-ease-out);
}

.hero-card.is-equipped {
  border-color: var(--glass-teal-border);
  background: linear-gradient(180deg, rgba(20, 42, 44, 0.92) 0%, rgba(12, 16, 22, 0.95) 100%);
}

.hero-card.is-locked {
  opacity: 0.88;
}

.hero-card.is-confirming {
  border-color: rgba(240, 203, 136, 0.65);
}

.card-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.card-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.card-badges {
  flex-wrap: wrap;
  gap: 6px;
}

.hero-name {
  margin: 0;
  font-size: var(--fs-title);
  font-weight: 700;
  line-height: 1.2;
  color: var(--glass-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.passive-line {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--glass-muted);
  line-height: 1.3;
}

.passive-prefix {
  color: var(--glass-subtle);
  font-weight: 600;
}

.card-footer {
  margin-top: auto;
  padding-top: 2px;
}

.confirm-yes {
  flex: 1;
}

.state-pill {
  width: 100%;
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 8px;
  padding: 6px 11px;
  font-size: var(--fs-sm);
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.state-pill.is-equipped {
  border: 1px solid var(--glass-teal-border);
  background: var(--glass-teal-soft);
  color: #99f6e4;
}

.state-pill.is-owned {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.055);
  color: var(--glass-muted);
}

.locked-wrap {
  min-height: 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--glass-danger-border);
  background: var(--glass-danger-bg);
}

.price-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--glass-danger);
}

.shortfall-text {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--glass-danger);
  text-align: right;
}

.w-full {
  width: 100%;
}
</style>
