<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ExtCatalogHero, ExtCatalogResponse, ExtViewerProfile } from '../../../shared/extension';
import { heroThumbSrc } from '../api';
import { fill, formatNumber, type ExtLocale, type ExtMessages, type HeroRoleKey } from '../i18n';
import ExtIcon from './ExtIcon.vue';
import StatBarGrid from './StatBarGrid.vue';

const props = defineProps<{
  catalog: ExtCatalogResponse;
  viewer: ExtViewerProfile | null;
  isLinked: boolean;
  busyKey: string | null;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  buyHero: [hero: ExtCatalogHero];
  buyFruit: [heroId: string];
  equipHero: [heroId: string];
  shareId: [];
}>();

const ROLE_FILTERS: readonly ('all' | HeroRoleKey)[] = ['all', 'tank', 'assassin', 'fighter', 'mage', 'ranger'];

const query = ref('');
const roleFilter = ref<'all' | HeroRoleKey>('all');
const confirmingHeroId = ref<string | null>(null);

const activeHero = computed(() =>
  props.viewer?.heroes.find((h) => h.isActive) ?? props.viewer?.heroes[0] ?? null,
);

const shopHeroes = computed(() => props.catalog.heroes.filter((h) => h.access === 'all'));
const roleHeroes = computed(() => props.catalog.heroes.filter((h) => h.access !== 'all'));

const filteredShopHeroes = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return shopHeroes.value.filter((hero) => {
    if (roleFilter.value !== 'all' && hero.role !== roleFilter.value) return false;
    if (needle && !hero.name.toLowerCase().includes(needle) && !hero.id.toLowerCase().includes(needle)) {
      return false;
    }
    return true;
  });
});

// Базовые полоски статов на Lv 1 (для честного сравнения героев в витрине)
const shopMaxStats = computed(() => {
  const pool = shopHeroes.value.length ? shopHeroes.value : props.catalog.heroes;
  return {
    health: Math.max(1, ...pool.map((h) => h.baseStats.health)),
    attack: Math.max(1, ...pool.map((h) => h.baseStats.attack)),
    defense: Math.max(1, ...pool.map((h) => h.baseStats.defense)),
    speed: Math.max(1, ...pool.map((h) => h.baseStats.speed)),
  };
});

const ownedSet = computed(() => new Set(props.viewer?.ownedHeroIds ?? []));

type CardState = 'equipped' | 'owned' | 'free' | 'affordable' | 'locked' | 'guest';

const getCardState = (hero: ExtCatalogHero): CardState => {
  if (!props.viewer) return 'guest';
  if (props.viewer.activeHeroId === hero.id) return 'equipped';
  if (ownedSet.value.has(hero.id)) return 'owned';
  if (hero.price === 0) return 'free';
  return props.viewer.coins >= hero.price ? 'affordable' : 'locked';
};

const shortfallFor = (hero: ExtCatalogHero): number =>
  props.viewer ? Math.max(0, hero.price - props.viewer.coins) : 0;

const onHeroAction = (hero: ExtCatalogHero) => {
  const state = getCardState(hero);
  if (state === 'guest') {
    emit('shareId');
    return;
  }
  if (state === 'owned') {
    emit('equipHero', hero.id);
    return;
  }
  if (state === 'affordable' || state === 'free') {
    if (hero.price === 0) {
      emit('buyHero', hero);
    } else {
      confirmingHeroId.value = hero.id;
    }
  }
};

const confirmBuy = (hero: ExtCatalogHero) => {
  confirmingHeroId.value = null;
  emit('buyHero', hero);
};

const cancelConfirm = () => {
  confirmingHeroId.value = null;
};

const resetFilters = () => {
  query.value = '';
  roleFilter.value = 'all';
};

const passiveHint = (role: HeroRoleKey): string =>
  props.catalog.rolePassives[role]?.short1v1[1]?.[props.locale] ?? '';

const accessLabel = (access: ExtCatalogHero['access']): string => {
  if (access === 'sub') return props.t.access.sub;
  if (access === 'mod') return props.t.access.mod;
  return props.t.access.supermod;
};
</script>

<template>
  <div class="shop-tab">
    <!-- Блок «Фрукт роста» для активного героя -->
    <div class="fruit-card fox-glass-row">
      <div class="fruit-left">
        <div class="fruit-avatar">
          <img
            v-if="activeHero"
            :src="heroThumbSrc(activeHero.skin)"
            :alt="activeHero.name"
            class="hero-img"
            width="44"
            height="44"
          />
          <ExtIcon v-else name="fruit" class="fruit-fallback-icon" />
        </div>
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
          v-if="!isLinked || !viewer"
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
          :disabled="busyKey !== null || viewer.coins < activeHero.fruitPrice"
          @click="emit('buyFruit', activeHero.heroId)"
        >
          <ExtIcon name="coin" class="btn-icon" />
          <span class="fox-mono">
            {{ fill(t.shop.fruitBuy, { price: formatNumber(activeHero.fruitPrice, locale) }) }}
          </span>
        </button>
      </div>
    </div>

    <!-- Поиск и фильтры по ролям -->
    <div class="shop-toolbar">
      <label class="search-box">
        <ExtIcon name="search" class="search-icon" />
        <input
          v-model="query"
          type="search"
          class="search-input"
          :placeholder="t.shop.searchPlaceholder"
          :aria-label="t.shop.searchPlaceholder"
        />
      </label>

      <div class="role-pills" role="tablist" aria-label="Role filter">
        <button
          v-for="role in ROLE_FILTERS"
          :key="role"
          type="button"
          class="role-pill"
          :class="{ 'is-active': roleFilter === role }"
          :aria-pressed="roleFilter === role"
          @click="roleFilter = role"
        >
          {{ role === 'all' ? t.shop.filterAll : t.roles[role] }}
        </button>
      </div>
    </div>

    <!-- Пустой результат фильтра -->
    <div v-if="!filteredShopHeroes.length" class="empty-state fox-glass-row">
      <p>{{ t.shop.emptySearch }}</p>
      <button type="button" class="fox-btn fox-btn--sm" @click="resetFilters">
        {{ t.shop.resetFilters }}
      </button>
    </div>

    <!-- Сетка героев магазина -->
    <div v-else class="hero-grid">
      <article
        v-for="hero in filteredShopHeroes"
        :key="hero.id"
        class="hero-card fox-glass-row"
        :class="[
          `is-${getCardState(hero)}`,
          { 'is-confirming': confirmingHeroId === hero.id },
        ]"
      >
        <div class="card-head">
          <div class="portrait-ring" :class="{ 'is-equipped': getCardState(hero) === 'equipped' }">
            <img
              :src="heroThumbSrc(hero.id)"
              :alt="hero.name"
              class="hero-img"
              loading="lazy"
              width="68"
              height="68"
            />
          </div>
          <div class="card-meta">
            <h3 class="hero-name">{{ hero.name }}</h3>
            <div class="hero-badges">
              <span class="fox-badge">{{ t.roles[hero.role] }}</span>
              <span v-if="hero.evolutions.length" class="fox-badge fox-badge--brass">
                {{ t.shop.evolutionBadge }}
              </span>
              <span v-else-if="hero.canAscend" class="fox-badge fox-badge--brass">
                {{ t.shop.ascendBadge }}
              </span>
            </div>
            <p v-if="passiveHint(hero.role)" class="passive-line">
              {{ t.shop.passiveLabel }}: {{ passiveHint(hero.role) }}
            </p>
          </div>
        </div>

        <StatBarGrid :stats="hero.baseStats" :max-stats="shopMaxStats" />

        <div class="card-footer">
          <template v-if="confirmingHeroId === hero.id">
            <div class="confirm-row">
              <button
                type="button"
                class="fox-btn fox-btn--brass fox-btn--sm confirm-yes"
                :disabled="busyKey !== null"
                @click="confirmBuy(hero)"
              >
                {{ fill(t.shop.confirm, { price: formatNumber(hero.price, locale) }) }}
              </button>
              <button
                type="button"
                class="fox-btn fox-btn--ghost fox-btn--sm"
                :disabled="busyKey !== null"
                @click="cancelConfirm"
              >
                {{ t.shop.cancel }}
              </button>
            </div>
          </template>

          <template v-else-if="getCardState(hero) === 'equipped'">
            <div class="state-pill is-equipped">
              <ExtIcon name="check" class="btn-icon" />
              {{ t.shop.equipped }}
            </div>
          </template>

          <template v-else-if="getCardState(hero) === 'owned'">
            <button
              type="button"
              class="fox-btn fox-btn--teal fox-btn--sm w-full"
              :disabled="busyKey !== null"
              @click="onHeroAction(hero)"
            >
              {{ t.heroes.equip }}
            </button>
          </template>

          <template v-else-if="getCardState(hero) === 'locked'">
            <div class="locked-wrap">
              <div class="price-chip is-locked">
                <ExtIcon name="coin" class="btn-icon" />
                <span class="fox-mono">{{ formatNumber(hero.price, locale) }}</span>
              </div>
              <span class="shortfall-text fox-mono">
                {{ fill(t.shop.needMore, { n: formatNumber(shortfallFor(hero), locale) }) }}
              </span>
            </div>
          </template>

          <template v-else>
            <button
              type="button"
              class="fox-btn fox-btn--brass fox-btn--sm w-full"
              :disabled="busyKey !== null"
              @click="onHeroAction(hero)"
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
    </div>

    <!-- Бонусные герои за роль/подписку -->
    <section v-if="roleHeroes.length" class="role-bonus">
      <header class="role-bonus-head">
        <strong>{{ t.shop.roleBonusTitle }}</strong>
        <span>{{ t.shop.roleBonusHint }}</span>
      </header>
      <div class="role-bonus-grid">
        <div v-for="hero in roleHeroes" :key="hero.id" class="role-mini fox-glass-row">
          <img
            :src="heroThumbSrc(hero.id)"
            :alt="hero.name"
            class="role-mini-img"
            loading="lazy"
            width="42"
            height="42"
          />
          <div class="role-mini-meta">
            <span class="role-mini-name">{{ hero.name }}</span>
            <div class="hero-badges">
              <span class="fox-badge fox-badge--brass">{{ accessLabel(hero.access) }}</span>
              <span class="fox-badge">{{ t.roles[hero.role] }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.shop-tab {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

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
  width: 44px;
  height: 44px;
  border-radius: 999px;
  border: 1px solid rgba(235, 204, 148, 0.4);
  background: rgba(8, 10, 16, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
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

.shop-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 150px;
  min-width: 140px;
}

.search-icon {
  position: absolute;
  left: 9px;
  width: 13px;
  height: 13px;
  color: var(--glass-subtle);
  pointer-events: none;
}

.search-input {
  width: 100%;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(8, 10, 16, 0.65);
  color: var(--glass-ink);
  padding: 6px 10px 6px 28px;
  font-size: 12px;
}

.search-input::placeholder {
  color: var(--glass-subtle);
}

.search-input:focus {
  border-color: rgba(235, 204, 148, 0.5);
  outline: none;
}

.role-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.role-pill {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: var(--glass-muted);
  border-radius: 999px;
  padding: 4px 9px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms, border-color 140ms, color 140ms;
}

.role-pill:hover {
  color: var(--glass-ink);
  border-color: rgba(235, 204, 148, 0.3);
}

.role-pill.is-active {
  border-color: rgba(235, 204, 148, 0.55);
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
}

.hero-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 9px;
}

.hero-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  border-radius: 12px;
  transition: border-color 160ms var(--glass-ease-out);
}

.hero-card.is-equipped {
  border-color: var(--glass-teal-border);
  background: linear-gradient(180deg, rgba(20, 42, 44, 0.92) 0%, rgba(12, 16, 22, 0.95) 100%);
}

.hero-card.is-locked {
  opacity: 0.86;
}

.hero-card.is-confirming {
  border-color: rgba(240, 203, 136, 0.65);
}

.card-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.portrait-ring {
  width: 64px;
  height: 64px;
  border-radius: 999px;
  border: 1px solid rgba(235, 204, 148, 0.32);
  background: radial-gradient(circle at 35% 30%, rgba(36, 40, 56, 0.95), rgba(10, 12, 18, 0.96));
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.portrait-ring.is-equipped {
  border-color: var(--glass-teal-border);
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.card-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hero-name {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--glass-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.passive-line {
  margin: 0;
  font-size: 10px;
  color: var(--glass-muted);
  line-height: 1.25;
}

.card-footer {
  margin-top: auto;
}

.confirm-row {
  display: flex;
  gap: 6px;
}

.confirm-yes {
  flex: 1;
}

.state-pill {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border-radius: 7px;
  padding: 5px 9px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.state-pill.is-equipped {
  border: 1px solid var(--glass-teal-border);
  background: var(--glass-teal-soft);
  color: #99f6e4;
}

.locked-wrap {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 7px;
  border: 1px solid var(--glass-danger-border);
  background: var(--glass-danger-bg);
}

.price-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 700;
  color: var(--glass-danger);
}

.shortfall-text {
  font-size: 10px;
  font-weight: 600;
  color: var(--glass-danger);
  text-align: right;
}

.w-full {
  width: 100%;
}

.btn-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

.empty-state {
  padding: 18px;
  border-radius: 12px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--glass-muted);
}

.empty-state p {
  margin: 0;
}

.role-bonus {
  margin-top: 4px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-top: 8px;
  border-top: 1px solid var(--glass-divider);
}

.role-bonus-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  font-size: 11px;
}

.role-bonus-head strong {
  color: var(--glass-brass-text);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-size: 10px;
}

.role-bonus-head span {
  color: var(--glass-subtle);
}

.role-bonus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 7px;
}

.role-mini {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 10px;
}

.role-mini-img {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: 1px solid rgba(235, 204, 148, 0.25);
  background: rgba(8, 10, 16, 0.72);
  object-fit: contain;
  flex-shrink: 0;
}

.role-mini-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.role-mini-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--glass-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
