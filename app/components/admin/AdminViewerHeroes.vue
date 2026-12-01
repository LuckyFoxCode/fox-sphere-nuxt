<script setup lang="ts">
// Герои зрителя карточками: портрет, уровень, статы на текущем уровне и этажи башни. Не купленные героев
// каталога показаны отдельной приглушённой строкой с ценой.
import { HEROES, getHeroById, getHeroStats, getMaxHeroStats, type HeroStats } from '#shared/heroes';
import type { AdminViewerDetails } from '#shared/viewers';
import { buildPortraitStyle } from '~/utils/heroPortrait';

const props = defineProps<{ heroes: AdminViewerDetails['heroes'] }>();

const STAT_ROWS = [
  { key: 'health', label: 'HP', bar: 'bg-error' },
  { key: 'attack', label: 'ATK', bar: 'bg-warning' },
  { key: 'defense', label: 'DEF', bar: 'bg-info' },
  { key: 'speed', label: 'SPD', bar: 'bg-success' },
] as const satisfies readonly { key: keyof HeroStats; label: string; bar: string }[];

const maxStats = getMaxHeroStats();

// Надетый первым, дальше по уровню
const owned = computed(() =>
  [...props.heroes]
    .sort((a, b) => Number(b.active) - Number(a.active) || b.level - a.level)
    .map((hero) => {
      const definition = getHeroById(hero.id);
      const stats = getHeroStats(hero.id, hero.level);
      return {
        ...hero,
        maxLevel: definition.maxLevel,
        portrait: buildPortraitStyle(definition),
        rows: STAT_ROWS.map((row) => ({
          ...row,
          value: Math.round(stats[row.key] * 10) / 10,
          share: maxStats[row.key] > 0 ? Math.min(100, Math.round((stats[row.key] / maxStats[row.key]) * 100)) : 0,
        })),
      };
    }),
);

const missing = computed(() => {
  const have = new Set(props.heroes.map((hero) => hero.id));
  return HEROES.filter((hero) => !have.has(hero.id)).map((hero) => ({ ...hero, portrait: buildPortraitStyle(hero) }));
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <UCard>
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-semibold text-highlighted">Герои</h2>
          <UBadge color="neutral" variant="subtle" size="lg">куплено {{ heroes.length }} из {{ HEROES.length }}</UBadge>
        </div>
      </template>

      <p v-if="!owned.length" class="text-sm text-muted">Героев пока нет.</p>
      <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="hero in owned"
          :key="hero.id"
          class="flex flex-col gap-4 rounded-lg border p-4"
          :class="hero.active ? 'border-primary/60 bg-primary/5' : 'border-default bg-elevated/30'"
        >
          <div class="flex items-center gap-4">
            <div
              class="size-20 shrink-0 overflow-hidden rounded-full border-2 border-default bg-elevated"
              :style="hero.portrait"
              role="img"
              :aria-label="hero.name"
            />
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="truncate text-xl font-semibold text-highlighted">{{ hero.name }}</h3>
                <UBadge v-if="hero.active" color="primary" variant="subtle" icon="i-lucide-check">надет</UBadge>
              </div>
              <div class="text-sm text-muted tabular-nums">Уровень {{ hero.level }} из {{ hero.maxLevel }}</div>
              <UProgress class="mt-1.5" size="sm" :model-value="hero.level" :max="hero.maxLevel" />
            </div>
          </div>

          <dl class="flex flex-col gap-2">
            <div v-for="row in hero.rows" :key="row.key" class="grid grid-cols-[2.5rem_1fr_3.5rem] items-center gap-2 text-sm">
              <dt class="font-medium text-muted">{{ row.label }}</dt>
              <dd class="h-2 overflow-hidden rounded-full bg-elevated" role="presentation">
                <div class="h-full rounded-full" :class="row.bar" :style="{ width: `${row.share}%` }" />
              </dd>
              <dd class="text-right font-semibold text-highlighted tabular-nums">{{ formatNumber(row.value) }}</dd>
            </div>
          </dl>

          <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-default pt-3 text-sm text-muted">
            <span class="flex items-center gap-1.5">
              <UIcon name="i-lucide-castle" class="size-4" />
              Этажей башни: <b class="text-highlighted tabular-nums">{{ hero.towerFloor }}</b>
            </span>
            <span>Куплен {{ formatDate(hero.since) }}</span>
          </div>
        </article>
      </div>
    </UCard>

    <UCard v-if="missing.length">
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">Ещё не куплены</h2>
      </template>
      <ul class="flex flex-wrap gap-3">
        <li v-for="hero in missing" :key="hero.id" class="flex items-center gap-3 rounded-lg border border-default px-3 py-2 opacity-80">
          <div class="size-10 shrink-0 overflow-hidden rounded-full border border-default bg-elevated" :style="hero.portrait" role="img" :aria-label="hero.name" />
          <div>
            <div class="font-medium text-highlighted">{{ hero.name }}</div>
            <div class="text-sm text-muted tabular-nums">{{ hero.price > 0 ? `${formatNumber(hero.price)} монет` : 'бесплатный' }}</div>
          </div>
        </li>
      </ul>
    </UCard>
  </div>
</template>
