<script setup lang="ts">
import { computed } from 'vue';
import type { ExtCatalogHero, ExtViewerHero } from '../../../shared/extension';
import type { HeroStats } from '../../../shared/heroes';
import { heroThumbSrc } from '../api';
import { fill, formatNumber, type ExtLocale, type ExtMessages } from '../i18n';
import ExtIcon from './ExtIcon.vue';
import HeroPortrait from './HeroPortrait.vue';
import StatBarGrid from './StatBarGrid.vue';

const props = defineProps<{
  hero: ExtViewerHero;
  catalogHero?: ExtCatalogHero;
  maxStats: HeroStats;
  ascensionMinLevel: number;
  coins: number;
  confirmingAscend: boolean;
  busy: boolean;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  equipHero: [heroId: string];
  buyFruit: [heroId: string];
  useSkin: [heroId: string, skinTier: number | null];
  requestAscend: [];
  confirmAscend: [];
  cancelAscend: [];
}>();

const starsText = (ascension: number) => (ascension > 0 ? '★'.repeat(ascension) : '');

const xpPercent = computed(() => {
  if (props.hero.level >= props.hero.maxLevel || props.hero.xpToNext <= 0) return 100;
  return Math.max(2, Math.min(100, Math.round((props.hero.xp / props.hero.xpToNext) * 100)));
});

const skinOptions = computed(() => {
  const def = props.catalogHero;
  if (!def || !def.evolutions.length) return [];
  const options: { key: string; label: string; tier: number | null; locked: boolean; minLevel: number }[] = [
    { key: 'auto', label: props.t.heroes.skinAuto, tier: null, locked: false, minLevel: 1 },
    { key: '1', label: fill(props.t.heroes.skinLv, { lv: 1 }), tier: 1, locked: false, minLevel: 1 },
  ];
  for (const evo of def.evolutions) {
    const unlocked = props.hero.unlockedSkinTiers.includes(evo.minLevel);
    options.push({
      key: String(evo.minLevel),
      label: unlocked
        ? fill(props.t.heroes.skinLv, { lv: evo.minLevel })
        : fill(props.t.heroes.skinLocked, { lv: evo.minLevel }),
      tier: evo.minLevel,
      locked: !unlocked,
      minLevel: evo.minLevel,
    });
  }
  return options;
});

const nextAscendBonus = computed((): string | null => {
  const mults = props.catalogHero?.ascensionMultipliers;
  if (!mults || props.hero.ascension >= 2) return null;
  const mult = props.hero.ascension === 1 ? mults[1] : mults[0];
  return `×${mult.toFixed(2)}`;
});
</script>

<template>
  <article
    class="my-hero-card fox-glass-row"
    :class="{ 'is-active': hero.isActive, 'is-inactive-role': !hero.accessible }"
  >
    <div class="card-top">
      <HeroPortrait
        :src="heroThumbSrc(hero.skin)"
        :alt="hero.name"
        :size="72"
        :highlighted="hero.isActive"
      />

      <div class="hero-info">
        <div class="name-row">
          <h3 class="hero-name">
            {{ hero.name }}
            <span v-if="hero.ascension > 0" class="asc-stars">{{ starsText(hero.ascension) }}</span>
          </h3>
        </div>

        <div class="hero-badges">
          <span class="fox-badge">{{ t.roles[hero.role] }}</span>
          <span class="fox-badge fox-badge--brass fox-mono">
            {{ fill(t.heroes.levelLabel, { lvl: hero.level }) }}
          </span>
          <span class="fox-badge fox-mono">{{ fill(t.heroes.passiveTier, { tier: hero.passiveTier }) }}</span>
          <span v-if="hero.towerFloor > 0" class="fox-badge fox-mono">
            {{ fill(t.heroes.towerFloor, { floor: hero.towerFloor }) }}
          </span>
        </div>

        <div class="xp-block">
          <div class="fox-xp-track">
            <div class="fox-xp-bar" :style="{ width: `${xpPercent}%` }" />
          </div>
          <span class="xp-caption fox-mono">
            {{
              hero.level >= hero.maxLevel
                ? t.heroes.maxLevel
                : fill(t.heroes.xpProgress, { xp: formatNumber(hero.xp, locale), max: formatNumber(hero.xpToNext, locale) })
            }}
          </span>
        </div>
      </div>
    </div>

    <StatBarGrid :stats="hero.stats" :max-stats="maxStats" />

    <!-- Выбор облика эволюции -->
    <div v-if="skinOptions.length" class="sub-row">
      <span class="sub-label">{{ t.heroes.skinLabel }}</span>
      <div class="skin-chips">
        <button
          v-for="opt in skinOptions"
          :key="opt.key"
          type="button"
          class="skin-chip"
          :class="{ 'is-selected': hero.skinTier === opt.tier, 'is-locked': opt.locked }"
          :disabled="busy || opt.locked || hero.skinTier === opt.tier"
          @click="emit('useSkin', hero.heroId, opt.tier)"
        >
          <ExtIcon v-if="opt.locked" name="lock" class="chip-icon" />
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Блок возвышения для 6 базовых героев -->
    <div v-if="hero.canAscend" class="sub-row">
      <span class="sub-label">{{ t.heroes.ascendLabel }}</span>
      <div class="ascend-content">
        <span v-if="hero.ascension >= 2" class="fox-badge fox-badge--brass">
          {{ t.heroes.ascendMax }}
        </span>
        <span v-else-if="hero.level < ascensionMinLevel" class="ascend-hint fox-mono">
          {{ fill(t.heroes.ascendNeedLv, { lv: ascensionMinLevel }) }}
          <template v-if="nextAscendBonus"> · {{ nextAscendBonus }}</template>
        </span>
        <template v-else-if="confirmingAscend && hero.nextAscensionPrice !== null">
          <div class="confirm-row ascend-confirm-row">
            <button
              type="button"
              class="fox-btn fox-btn--brass fox-btn--sm"
              :disabled="busy"
              @click="emit('confirmAscend')"
            >
              {{
                fill(t.heroes.ascendConfirm, {
                  stars: starsText(hero.ascension + 1),
                  price: formatNumber(hero.nextAscensionPrice, locale),
                })
              }}
            </button>
            <button
              type="button"
              class="fox-btn fox-btn--ghost fox-btn--sm"
              @click="emit('cancelAscend')"
            >
              {{ t.shop.cancel }}
            </button>
          </div>
        </template>
        <button
          v-else-if="hero.nextAscensionPrice !== null"
          type="button"
          class="fox-btn fox-btn--brass fox-btn--sm"
          :disabled="busy || coins < hero.nextAscensionPrice"
          @click="emit('requestAscend')"
        >
          <ExtIcon name="star" class="chip-icon" />
          <span class="fox-mono">
            {{
              fill(t.heroes.ascendBtn, {
                stars: starsText(hero.ascension + 1),
                price: formatNumber(hero.nextAscensionPrice, locale),
              })
            }}
            <template v-if="nextAscendBonus"> ({{ nextAscendBonus }})</template>
          </span>
        </button>
      </div>
    </div>

    <!-- Пометка, если подписка/роль истекла -->
    <div v-if="!hero.accessible" class="role-expired-note">
      <ExtIcon name="lock" class="chip-icon" />
      <span>{{ t.heroes.roleExpired }}. {{ t.heroes.roleHint }}</span>
    </div>

    <!-- Действия -->
    <div class="card-actions">
      <button
        v-if="!hero.isActive"
        type="button"
        class="fox-btn fox-btn--teal fox-btn--sm flex-1"
        :disabled="busy || !hero.accessible"
        @click="emit('equipHero', hero.heroId)"
      >
        {{ t.heroes.equip }}
      </button>
      <span v-else class="equipped-indicator">
        <ExtIcon name="check" class="chip-icon" />
        {{ t.heroes.equipped }}
      </span>

      <button
        v-if="hero.fruitPrice !== null"
        type="button"
        class="fox-btn fox-btn--brass fox-btn--sm"
        :disabled="busy || coins < hero.fruitPrice"
        @click="emit('buyFruit', hero.heroId)"
      >
        <ExtIcon name="fruit" class="chip-icon" />
        <span class="fox-mono">
          {{ fill(t.heroes.fruitBtn, { price: formatNumber(hero.fruitPrice, locale) }) }}
        </span>
      </button>
    </div>
  </article>
</template>

<style scoped>
.my-hero-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 15px;
  border-radius: 13px;
}

.my-hero-card.is-active {
  border-color: var(--glass-teal-border);
  background: linear-gradient(180deg, rgba(20, 42, 44, 0.92) 0%, rgba(12, 16, 22, 0.95) 100%);
}

.my-hero-card.is-inactive-role {
  opacity: 0.8;
}

.card-top {
  display: flex;
  align-items: flex-start;
  gap: 13px;
}

.hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.hero-name {
  margin: 0;
  font-size: var(--fs-hero);
  font-weight: 700;
  line-height: 1.2;
  color: var(--glass-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.asc-stars {
  color: var(--glass-brass);
  margin-left: 4px;
  font-size: 14px;
}

.xp-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.xp-caption {
  font-size: var(--fs-xs);
  color: var(--glass-muted);
}

.sub-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  padding-top: 9px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.sub-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--glass-subtle);
}

.skin-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.skin-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: var(--glass-muted);
  padding: 5px 10px;
  font-size: var(--fs-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms, border-color 140ms, color 140ms;
}

.skin-chip:hover:not(:disabled) {
  color: var(--glass-ink);
  border-color: rgba(235, 204, 148, 0.35);
}

.skin-chip.is-selected {
  border-color: rgba(235, 204, 148, 0.58);
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
  cursor: default;
}

.skin-chip.is-locked {
  opacity: 0.62;
  cursor: not-allowed;
}

.ascend-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ascend-hint {
  font-size: var(--fs-sm);
  font-weight: 500;
  color: var(--glass-muted);
}

.ascend-confirm-row {
  gap: 6px;
  flex-wrap: wrap;
}

.role-expired-note {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 9px;
  border: 1px solid rgba(235, 204, 148, 0.3);
  background: rgba(230, 181, 102, 0.09);
  color: var(--glass-brass-text);
  font-size: var(--fs-sm);
  line-height: 1.4;
}

.card-actions {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 2px;
}

.flex-1 {
  flex: 1;
}

.equipped-indicator {
  flex: 1;
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px solid var(--glass-teal-border);
  background: var(--glass-teal-soft);
  color: #99f6e4;
  font-size: var(--fs-sm);
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.chip-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}
</style>
