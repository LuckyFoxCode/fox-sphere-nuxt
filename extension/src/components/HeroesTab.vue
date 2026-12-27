<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ExtCatalogHero, ExtCatalogResponse, ExtViewerHero, ExtViewerProfile } from '../../../shared/extension';
import { heroThumbSrc } from '../api';
import { fill, formatNumber, type ExtLocale, type ExtMessages } from '../i18n';
import ExtIcon from './ExtIcon.vue';
import StatBarGrid from './StatBarGrid.vue';

const props = defineProps<{
  catalog: ExtCatalogResponse;
  viewer: ExtViewerProfile | null;
  busyKey: string | null;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  equipHero: [heroId: string];
  buyFruit: [heroId: string];
  useSkin: [heroId: string, skinTier: number | null];
  ascendHero: [heroId: string];
}>();

const confirmingAscendId = ref<string | null>(null);

const catalogMap = computed(() => {
  const map = new Map<string, ExtCatalogHero>();
  for (const h of props.catalog.heroes) map.set(h.id, h);
  return map;
});

const sortedHeroes = computed(() => {
  if (!props.viewer) return [];
  return [...props.viewer.heroes].sort((a, b) => {
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    if (a.accessible !== b.accessible) return a.accessible ? -1 : 1;
    return b.level - a.level;
  });
});

const starsText = (ascension: number) => (ascension > 0 ? '★'.repeat(ascension) : '');

const xpPercent = (hero: ExtViewerHero): number => {
  if (hero.level >= hero.maxLevel || hero.xpToNext <= 0) return 100;
  return Math.max(2, Math.min(100, Math.round((hero.xp / hero.xpToNext) * 100)));
};

const skinOptions = (hero: ExtViewerHero) => {
  const def = catalogMap.value.get(hero.heroId);
  if (!def || !def.evolutions.length) return [];
  const options: { key: string; label: string; tier: number | null; locked: boolean; minLevel: number }[] = [
    { key: 'auto', label: props.t.heroes.skinAuto, tier: null, locked: false, minLevel: 1 },
    { key: '1', label: fill(props.t.heroes.skinLv, { lv: 1 }), tier: 1, locked: false, minLevel: 1 },
  ];
  for (const evo of def.evolutions) {
    const unlocked = hero.unlockedSkinTiers.includes(evo.minLevel);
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
};

const nextAscendBonus = (hero: ExtViewerHero): string | null => {
  const def = catalogMap.value.get(hero.heroId);
  const mults = def?.ascensionMultipliers;
  if (!mults || hero.ascension >= 2) return null;
  const mult = hero.ascension === 1 ? mults[1] : mults[0];
  return `×${mult.toFixed(2)}`;
};

const confirmAscend = (heroId: string) => {
  confirmingAscendId.value = null;
  emit('ascendHero', heroId);
};
</script>

<template>
  <div class="heroes-tab">
    <div v-if="!viewer || !sortedHeroes.length" class="empty-state fox-glass-row">
      <ExtIcon name="heroes" class="empty-icon" />
      <strong>{{ t.heroes.emptyTitle }}</strong>
      <p>{{ t.heroes.emptyBody }}</p>
    </div>

    <div v-else class="heroes-grid">
      <article
        v-for="hero in sortedHeroes"
        :key="hero.heroId"
        class="my-hero-card fox-glass-row"
        :class="{ 'is-active': hero.isActive, 'is-inactive-role': !hero.accessible }"
      >
        <div class="card-top">
          <div class="portrait-ring" :class="{ 'is-active': hero.isActive }">
            <img
              :src="heroThumbSrc(hero.skin)"
              :alt="hero.name"
              class="hero-img"
              width="66"
              height="66"
            />
          </div>

          <div class="hero-info">
            <div class="name-row">
              <h3 class="hero-name">
                {{ hero.name }}
                <span v-if="hero.ascension > 0" class="asc-stars">{{ starsText(hero.ascension) }}</span>
              </h3>
              <span v-if="hero.isActive" class="fox-badge fox-badge--teal">{{ t.heroes.equipped }}</span>
            </div>

            <div class="badges-row">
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
                <div class="fox-xp-bar" :style="{ width: `${xpPercent(hero)}%` }" />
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

        <StatBarGrid :stats="hero.stats" :max-stats="catalog.maxStats" />

        <!-- Выбор облика эволюции -->
        <div v-if="skinOptions(hero).length" class="sub-row">
          <span class="sub-label">{{ t.heroes.skinLabel }}</span>
          <div class="skin-chips">
            <button
              v-for="opt in skinOptions(hero)"
              :key="opt.key"
              type="button"
              class="skin-chip"
              :class="{ 'is-selected': hero.skinTier === opt.tier, 'is-locked': opt.locked }"
              :disabled="busyKey !== null || opt.locked || hero.skinTier === opt.tier"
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
            <span v-else-if="hero.level < catalog.ascensionMinLevel" class="ascend-hint fox-mono">
              {{ fill(t.heroes.ascendNeedLv, { lv: catalog.ascensionMinLevel }) }}
              <template v-if="nextAscendBonus(hero)"> · {{ nextAscendBonus(hero) }}</template>
            </span>
            <template v-else-if="confirmingAscendId === hero.heroId && hero.nextAscensionPrice !== null">
              <div class="confirm-row">
                <button
                  type="button"
                  class="fox-btn fox-btn--brass fox-btn--sm"
                  :disabled="busyKey !== null"
                  @click="confirmAscend(hero.heroId)"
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
                  @click="confirmingAscendId = null"
                >
                  {{ t.shop.cancel }}
                </button>
              </div>
            </template>
            <button
              v-else-if="hero.nextAscensionPrice !== null"
              type="button"
              class="fox-btn fox-btn--brass fox-btn--sm"
              :disabled="busyKey !== null || viewer.coins < hero.nextAscensionPrice"
              @click="confirmingAscendId = hero.heroId"
            >
              <ExtIcon name="star" class="chip-icon" />
              <span class="fox-mono">
                {{
                  fill(t.heroes.ascendBtn, {
                    stars: starsText(hero.ascension + 1),
                    price: formatNumber(hero.nextAscensionPrice, locale),
                  })
                }}
                <template v-if="nextAscendBonus(hero)"> ({{ nextAscendBonus(hero) }})</template>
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
            :disabled="busyKey !== null || !hero.accessible"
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
            :disabled="busyKey !== null || viewer.coins < hero.fruitPrice"
            @click="emit('buyFruit', hero.heroId)"
          >
            <ExtIcon name="fruit" class="chip-icon" />
            <span class="fox-mono">
              {{ fill(t.heroes.fruitBtn, { price: formatNumber(hero.fruitPrice, locale) }) }}
            </span>
          </button>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.heroes-tab {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.empty-state {
  padding: 24px 16px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
  color: var(--glass-muted);
  font-size: 12px;
}

.empty-state strong {
  color: var(--glass-ink);
  font-size: 14px;
}

.empty-state p {
  margin: 0;
  max-width: 300px;
}

.empty-icon {
  width: 28px;
  height: 28px;
  color: var(--glass-brass-soft);
}

.heroes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 10px;
}

.my-hero-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 11px;
  border-radius: 12px;
}

.my-hero-card.is-active {
  border-color: var(--glass-teal-border);
  background: linear-gradient(180deg, rgba(20, 42, 44, 0.92) 0%, rgba(12, 16, 22, 0.95) 100%);
}

.my-hero-card.is-inactive-role {
  opacity: 0.78;
}

.card-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.portrait-ring {
  width: 66px;
  height: 66px;
  border-radius: 999px;
  border: 1px solid rgba(235, 204, 148, 0.34);
  background: radial-gradient(circle at 35% 30%, rgba(36, 40, 56, 0.95), rgba(10, 12, 18, 0.96));
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.portrait-ring.is-active {
  border-color: var(--glass-teal-border);
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.hero-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--glass-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.asc-stars {
  color: var(--glass-brass);
  margin-left: 3px;
  font-size: 13px;
}

.badges-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.xp-block {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.xp-caption {
  font-size: 10px;
  color: var(--glass-muted);
}

.sub-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.sub-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--glass-subtle);
}

.skin-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.skin-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: var(--glass-muted);
  padding: 3px 8px;
  font-size: 11px;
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
  opacity: 0.5;
  cursor: not-allowed;
}

.ascend-content {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.ascend-hint {
  font-size: 11px;
  color: var(--glass-subtle);
}

.confirm-row {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.role-expired-note {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid rgba(235, 204, 148, 0.28);
  background: rgba(230, 181, 102, 0.08);
  color: var(--glass-brass-text);
  font-size: 11px;
}

.card-actions {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 7px;
  padding-top: 2px;
}

.flex-1 {
  flex: 1;
}

.equipped-indicator {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 8px;
  border-radius: 7px;
  border: 1px solid var(--glass-teal-border);
  background: var(--glass-teal-soft);
  color: #99f6e4;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.chip-icon {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}
</style>
