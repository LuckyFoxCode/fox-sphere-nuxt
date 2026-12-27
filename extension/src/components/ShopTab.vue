<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ExtCatalogHero, ExtCatalogResponse, ExtViewerProfile } from '../../../shared/extension';
import { heroThumbSrc } from '../api';
import type { ExtLocale, ExtMessages, HeroRoleKey } from '../i18n';
import ExtIcon from './ExtIcon.vue';
import HeroPortrait from './HeroPortrait.vue';
import ShopFruitBar from './ShopFruitBar.vue';
import ShopHeroCard, { type ShopCardState } from './ShopHeroCard.vue';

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

const getCardState = (hero: ExtCatalogHero): ShopCardState => {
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
    <ShopFruitBar
      :active-hero="activeHero"
      :coins="viewer ? viewer.coins : null"
      :is-linked="isLinked"
      :busy="busyKey !== null"
      :locale="locale"
      :t="t"
      @buy-fruit="emit('buyFruit', $event)"
      @share-id="emit('shareId')"
    />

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

      <div class="role-pills" role="group" aria-label="Role filter">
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
    <div v-if="!filteredShopHeroes.length" class="empty-state shop-empty fox-glass-row">
      <p>{{ t.shop.emptySearch }}</p>
      <button type="button" class="fox-btn fox-btn--sm" @click="resetFilters">
        {{ t.shop.resetFilters }}
      </button>
    </div>

    <!-- Сетка героев магазина -->
    <div v-else class="hero-grid">
      <ShopHeroCard
        v-for="hero in filteredShopHeroes"
        :key="hero.id"
        :hero="hero"
        :state="getCardState(hero)"
        :shortfall="shortfallFor(hero)"
        :max-stats="shopMaxStats"
        :passive-hint="passiveHint(hero.role)"
        :confirming="confirmingHeroId === hero.id"
        :busy="busyKey !== null"
        :locale="locale"
        :t="t"
        @action="onHeroAction(hero)"
        @confirm="confirmBuy(hero)"
        @cancel="cancelConfirm"
      />
    </div>

    <!-- Бонусные герои за роль/подписку -->
    <section v-if="roleHeroes.length" class="role-bonus">
      <header class="role-bonus-head">
        <strong>{{ t.shop.roleBonusTitle }}</strong>
        <span>{{ t.shop.roleBonusHint }}</span>
      </header>
      <div class="role-bonus-grid">
        <div v-for="hero in roleHeroes" :key="hero.id" class="role-mini fox-glass-row">
          <HeroPortrait :src="heroThumbSrc(hero.id)" :alt="hero.name" :size="44" lazy />
          <div class="role-mini-meta">
            <span class="role-mini-name">{{ hero.name }}</span>
            <div class="hero-badges role-mini-badges">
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
  gap: 14px;
}

.shop-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 180px;
  min-width: 160px;
}

.search-icon {
  position: absolute;
  left: 11px;
  width: 15px;
  height: 15px;
  color: var(--glass-subtle);
  pointer-events: none;
}

.search-input {
  width: 100%;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(8, 10, 16, 0.65);
  color: var(--glass-ink);
  padding: 8px 12px 8px 34px;
  font-size: var(--fs-base);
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
  gap: 6px;
}

.role-pill {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.045);
  color: var(--glass-muted);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: var(--fs-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms, border-color 140ms, color 140ms;
}

.role-pill:hover {
  color: var(--glass-ink);
  border-color: rgba(235, 204, 148, 0.34);
}

.role-pill.is-active {
  border-color: rgba(235, 204, 148, 0.58);
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
}

.hero-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.shop-empty {
  padding: 22px;
  gap: 12px;
}

.role-bonus {
  margin-top: 4px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid var(--glass-divider);
}

.role-bonus-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  font-size: var(--fs-sm);
  line-height: 1.4;
}

.role-bonus-head strong {
  color: var(--glass-brass-text);
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-size: var(--fs-xs);
}

.role-bonus-head span {
  color: var(--glass-muted);
}

.role-bonus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 10px;
}

.role-mini {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 11px;
  border-radius: 11px;
  min-width: 0;
}

.role-mini-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.role-mini-badges {
  flex-wrap: nowrap;
  gap: 5px;
  overflow: hidden;
}

.role-mini-badges .fox-badge {
  flex-shrink: 0;
}

.role-mini-name {
  font-size: var(--fs-base);
  font-weight: 600;
  color: var(--glass-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
