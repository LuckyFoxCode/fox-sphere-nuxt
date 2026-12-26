<script setup lang="ts">
// Герои зрителя карточками: портрет, уровень, статы на текущем уровне и этажи башни. Не купленные героев
// каталога показаны отдельной приглушённой строкой с ценой.
import { ascensionStars, getHeroById, getHeroStats, getMaxHeroStats, getReleasedHeroes, type HeroStats } from '#shared/heroes';
import type { AdminViewerDetails } from '#shared/viewers';
import { buildPortraitStyle } from '~/utils/heroPortrait';
import { fill, INTL_LOCALES, type SiteLocale } from '#shared/siteLocale';
import { siteText } from '#shared/siteText';
import { formatDateIn } from '~/utils/siteFormat';

// locale — язык сайта для зрителей; админка не передаёт его и остаётся русской
const props = withDefaults(defineProps<{ heroes: AdminViewerDetails['heroes']; locale?: SiteLocale }>(), { locale: 'ru' });
const t = computed(() => siteText(props.locale).heroCards);
const heroesText = computed(() => siteText(props.locale).heroes);
const releasedHeroes = getReleasedHeroes();
const number = computed(() => new Intl.NumberFormat(INTL_LOCALES[props.locale]));
const formatNumber = (value: number): string => number.value.format(value);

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
      const stats = getHeroStats(hero.id, hero.level, hero.ascension);
      return {
        ...hero,
        stars: ascensionStars(hero.ascension),
        role: definition.role,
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
  return releasedHeroes.filter((hero) => !have.has(hero.id)).map((hero) => {
    const stats = getHeroStats(hero.id, 1);
    return {
      ...hero,
      portrait: buildPortraitStyle(hero),
      // Статы на 1 уровне: что зритель получит, купив героя
      base: STAT_ROWS.map((row) => ({ key: row.key, label: row.label, value: Math.round(stats[row.key] * 10) / 10 })),
    };
  });
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <UCard>
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-semibold text-highlighted">{{ t.title }}</h2>
          <UBadge color="neutral" variant="subtle" size="lg">{{ fill(t.bought, { a: heroes.length, b: releasedHeroes.length }) }}</UBadge>
        </div>
      </template>

      <p v-if="!owned.length" class="text-sm text-muted">{{ t.none }}</p>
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
                <UBadge v-if="hero.stars" color="warning" variant="soft">{{ hero.stars }}</UBadge>
                <UBadge color="neutral" variant="subtle">{{ heroesText.roles[hero.role].label }}</UBadge>
                <UBadge v-if="hero.active" color="primary" variant="subtle" icon="i-lucide-check">{{ t.active }}</UBadge>
              </div>
              <div class="text-sm text-muted tabular-nums">{{ fill(t.level, { n: hero.level, m: hero.maxLevel }) }}</div>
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
              {{ t.floors }} <b class="text-highlighted tabular-nums">{{ hero.towerFloor }}</b>
            </span>
            <span>{{ fill(t.boughtOn, { date: formatDateIn(locale, hero.since) }) }}</span>
          </div>
        </article>
      </div>
    </UCard>

    <UCard v-if="missing.length">
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">{{ t.notBought }}</h2>
      </template>
      <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <li v-for="hero in missing" :key="hero.id" class="flex items-center gap-4 rounded-lg border border-dashed border-default p-3">
          <div class="relative shrink-0">
            <div class="size-16 overflow-hidden rounded-xl border border-default bg-elevated grayscale" :style="hero.portrait" role="img" :aria-label="hero.name" />
            <span class="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full border border-default bg-default">
              <UIcon name="i-lucide-lock" class="size-3.5 text-muted" />
            </span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center justify-between gap-x-2">
              <h3 class="truncate text-lg font-semibold text-highlighted">{{ hero.name }}</h3>
              <span v-if="hero.access !== 'all'" class="text-xs font-semibold text-muted">
                {{ heroesText.access[hero.access] }}
              </span>
              <span v-else class="flex items-center gap-1 text-sm font-semibold text-primary tabular-nums">
                <UIcon name="i-lucide-coins" class="size-4" />
                {{ hero.price > 0 ? formatNumber(hero.price) : t.free }}
              </span>
            </div>
            <div class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted tabular-nums">
              <span v-for="stat in hero.base" :key="stat.key">{{ stat.label }} <b class="text-highlighted">{{ formatNumber(stat.value) }}</b></span>
            </div>
          </div>
        </li>
      </ul>
    </UCard>
  </div>
</template>
