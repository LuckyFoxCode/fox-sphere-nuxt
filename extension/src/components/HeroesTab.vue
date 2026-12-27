<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ExtCatalogHero, ExtCatalogResponse, ExtViewerProfile } from '../../../shared/extension';
import type { ExtLocale, ExtMessages } from '../i18n';
import ExtIcon from './ExtIcon.vue';
import MyHeroCard from './MyHeroCard.vue';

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

const confirmAscend = (heroId: string) => {
  confirmingAscendId.value = null;
  emit('ascendHero', heroId);
};
</script>

<template>
  <div class="heroes-tab">
    <div v-if="!viewer || !sortedHeroes.length" class="empty-state heroes-empty fox-glass-row">
      <ExtIcon name="heroes" class="empty-icon" />
      <strong>{{ t.heroes.emptyTitle }}</strong>
      <p>{{ t.heroes.emptyBody }}</p>
    </div>

    <div v-else class="heroes-grid">
      <MyHeroCard
        v-for="hero in sortedHeroes"
        :key="hero.heroId"
        :hero="hero"
        :catalog-hero="catalogMap.get(hero.heroId)"
        :max-stats="catalog.maxStats"
        :ascension-min-level="catalog.ascensionMinLevel"
        :coins="viewer.coins"
        :confirming-ascend="confirmingAscendId === hero.heroId"
        :busy="busyKey !== null"
        :locale="locale"
        :t="t"
        @equip-hero="emit('equipHero', $event)"
        @buy-fruit="emit('buyFruit', $event)"
        @use-skin="(heroId, tier) => emit('useSkin', heroId, tier)"
        @request-ascend="confirmingAscendId = hero.heroId"
        @confirm-ascend="confirmAscend(hero.heroId)"
        @cancel-ascend="confirmingAscendId = null"
      />
    </div>
  </div>
</template>

<style scoped>
.heroes-tab {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.heroes-empty {
  padding: 24px 16px;
  gap: 6px;
}

.heroes-empty strong {
  color: var(--glass-ink);
  font-size: var(--fs-title);
}

.heroes-empty p {
  max-width: 380px;
}

.empty-icon {
  width: 32px;
  height: 32px;
  color: var(--glass-brass-soft);
}

.heroes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 14px;
  align-items: stretch;
}
</style>
