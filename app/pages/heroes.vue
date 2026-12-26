<script setup lang="ts">
// Герои и магазин: открытые герои с классами, ценами/доступом, переключателем скинов эволюции и тизером будущих.
import {
  canHeroAscend,
  getHeroStats,
  getReleasedHeroes,
  HERO_ASCENSION_COSTS,
  HEROES,
  isHeroReleased,
  resolveHeroSkinKey,
  type HeroAscension,
  type HeroDefinition,
  type HeroReleaseOverrides,
  type HeroRole,
} from '#shared/heroes';
import {
  formatPassiveTierLabel,
  ROLE_PASSIVES,
  type PassiveTier,
} from '#shared/passives';
import { FRUIT_PRICE_PER_LEVEL, fruitPrice } from '#shared/tower';
import { buildPortraitStyle } from '~/utils/heroPortrait';

definePageMeta({ layout: 'site' });
const { t, fill, locale } = useSiteI18n();
useHead({ title: () => t.value.heroes.title });

const { info, load } = usePublicInfo();
onMounted(load);
const prefix = computed(() => info.value?.prefix ?? '!');

const { data: releases } = await useFetch<HeroReleaseOverrides>('/api/heroes-releases', {
  default: () => ({}),
});

const heroes = computed(() =>
  getReleasedHeroes(releases.value).map((hero) => {
    const asc = ascensionOf(hero);
    return {
      ...hero,
      canAscend: canHeroAscend(hero),
      first: getHeroStats(hero.id, 1),
      last: getHeroStats(hero.id, hero.maxLevel, asc),
    };
  }),
);

const upcomingHeroes = computed(() => HEROES.filter((hero) => !isHeroReleased(hero, releases.value)));

// Выбранная стадия просмотра скина на карточке (1 — базовый, 2 — 15 ур., 3 — 50 ур.)
const previewStage = reactive<Record<string, number>>({});
const stageOf = (heroId: string): number => previewStage[heroId] ?? 1;

// Выбранная ступень Возвышения для предпросмотра статов у 6 базовых героев (0 — без звёзд, 1 — ★, 2 — ★★)
const previewAscension = reactive<Record<string, HeroAscension>>({});
const ascensionOf = (hero: HeroDefinition): HeroAscension =>
  canHeroAscend(hero) ? (previewAscension[hero.id] ?? 0) : 0;

const skinKeyForStage = (hero: HeroDefinition, stage: number): string => {
  if (!hero.evolutions?.length || stage <= 1) return hero.id;
  const evo = hero.evolutions[stage - 2];
  return evo ? resolveHeroSkinKey(hero.id, evo.minLevel, evo.minLevel) : hero.id;
};

const stageLevelsOf = (hero: HeroDefinition): number[] => [1, ...(hero.evolutions?.map((evo) => evo.minLevel) ?? [])];

const passiveTierForStage = (hero: HeroDefinition, stage: number): PassiveTier => {
  if (hero.evolutions?.length) {
    if (stage >= 3) return 3;
    if (stage === 2) return 2;
    return 1;
  }
  if (canHeroAscend(hero)) {
    const asc = ascensionOf(hero);
    if (asc === 2) return 3;
    if (asc === 1) return 2;
    return 1;
  }
  return 1;
};

const ROLE_META: Record<HeroRole, { icon: string; color: 'info' | 'error' | 'warning' | 'secondary' | 'success' }> = {
  tank: { icon: 'i-lucide-shield', color: 'info' },
  assassin: { icon: 'i-lucide-swords', color: 'error' },
  fighter: { icon: 'i-lucide-sword', color: 'warning' },
  mage: { icon: 'i-lucide-sparkles', color: 'secondary' },
  ranger: { icon: 'i-lucide-crosshair', color: 'success' },
};

const stats = [
  { key: 'health', icon: 'i-lucide-heart', color: 'text-error' },
  { key: 'attack', icon: 'i-lucide-sword', color: 'text-warning' },
  { key: 'defense', icon: 'i-lucide-shield', color: 'text-info' },
  { key: 'speed', icon: 'i-lucide-zap', color: 'text-success' },
] as const;
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.heroes.title }}</h1>
      <p class="text-sm text-muted">{{ t.heroes.intro }}</p>
    </div>

    <UCard>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">{{ t.heroes.howTitle }}</h2>
      </template>
      <ul class="list-disc space-y-1 pl-5 text-sm">
        <li><code>{{ prefix }}shop</code> {{ t.heroes.shop }}</li>
        <li>
          <code>{{ prefix }}buy hero &lt;{{ t.heroes.name }}&gt;</code> {{ t.heroes.buyHero }}
          <code>{{ prefix }}use hero &lt;{{ t.heroes.name }}&gt;</code> {{ t.heroes.useHero }}
        </li>
        <li>
          <code>{{ prefix }}buy fruit</code>{{ fill(t.heroes.fruit, { price: FRUIT_PRICE_PER_LEVEL, first: fruitPrice(1), second: fruitPrice(2) }) }}
        </li>
        <li>
          <code>{{ prefix }}use skin &lt;1|2|3|auto&gt;</code> {{ t.heroes.skin }}
        </li>
        <li>
          <code>{{ prefix }}ascend</code> {{ fill(t.heroes.ascend, { c1: HERO_ASCENSION_COSTS[1], c2: HERO_ASCENSION_COSTS[2] }) }}
        </li>
        <li>{{ t.heroes.xp }}</li>
      </ul>
    </UCard>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 *:h-full">
      <UCard v-for="hero in heroes" :id="hero.id" :key="hero.id" class="scroll-mt-24">
        <div class="flex flex-col gap-3">
          <div class="flex items-start gap-3">
            <div class="flex shrink-0 flex-col items-center gap-1.5">
              <!-- Увеличено: у стартовых (front.webp) вокруг фигуры много пустого поля, у новых (idle.webp) фигура крупнее -->
              <div class="size-20 shrink-0 overflow-hidden rounded-lg bg-elevated/50">
                <div
                  class="size-full"
                  :class="hero.portrait ? 'scale-165' : 'scale-125'"
                  :style="buildPortraitStyle(hero, skinKeyForStage(hero, stageOf(hero.id)))"
                  role="img"
                  :aria-label="hero.name"
                />
              </div>
              <div
                v-if="hero.evolutions?.length"
                class="flex items-center gap-1"
                role="group"
                :aria-label="hero.name"
              >
                <button
                  v-for="(lv, idx) in stageLevelsOf(hero)"
                  :key="lv"
                  type="button"
                  class="flex size-6 items-center justify-center rounded border text-xs font-semibold tabular-nums transition-colors"
                  :class="
                    stageOf(hero.id) === idx + 1
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-default bg-elevated/50 text-muted hover:text-highlighted'
                  "
                  :aria-pressed="stageOf(hero.id) === idx + 1"
                  :title="`Lv ${lv}`"
                  @click="previewStage[hero.id] = idx + 1"
                >
                  {{ idx + 1 }}
                </button>
              </div>
              <div
                v-else-if="hero.canAscend"
                class="flex items-center gap-1"
                role="group"
                :aria-label="hero.name"
              >
                <button
                  v-for="tier in ([0, 1, 2] as const)"
                  :key="tier"
                  type="button"
                  class="flex h-6 min-w-6 items-center justify-center rounded border px-1 text-xs font-semibold transition-colors"
                  :class="
                    ascensionOf(hero) === tier
                      ? 'border-warning bg-warning/15 text-warning'
                      : 'border-default bg-elevated/50 text-muted hover:text-highlighted'
                  "
                  :aria-pressed="ascensionOf(hero) === tier"
                  :title="tier === 0 ? 'Lv 50' : tier === 1 ? `★ (${HERO_ASCENSION_COSTS[1]})` : `★★ (${HERO_ASCENSION_COSTS[2]})`"
                  @click="previewAscension[hero.id] = tier"
                >
                  {{ tier === 0 ? '50' : '★'.repeat(tier) }}
                </button>
              </div>
            </div>
            <div class="min-w-0">
              <h3 class="truncate text-lg font-semibold text-highlighted">{{ hero.name }}</h3>
              <div class="mt-1 flex flex-wrap items-center gap-1.5">
                <UBadge
                  v-if="hero.access !== 'all'"
                  :color="hero.access === 'sub' ? 'secondary' : hero.access === 'mod' ? 'success' : 'info'"
                  variant="soft"
                  :icon="hero.access === 'sub' ? 'i-lucide-star' : hero.access === 'mod' ? 'i-lucide-shield' : 'i-lucide-bot'"
                >
                  {{ t.heroes.access[hero.access] }}
                </UBadge>
                <UBadge
                  v-else
                  :color="hero.price ? 'primary' : 'success'"
                  variant="soft"
                  :icon="hero.price ? 'i-lucide-coins' : undefined"
                >
                  {{ hero.price ? fill(t.heroes.coins, { n: hero.price }) : t.heroes.free }}
                </UBadge>
                <UBadge
                  :color="ROLE_META[hero.role].color"
                  variant="subtle"
                  :icon="ROLE_META[hero.role].icon"
                >
                  {{ t.heroes.roles[hero.role].label }}
                </UBadge>
              </div>
              <div class="mt-1 text-xs text-muted">
                {{ fill(t.heroes.levels, { n: hero.maxLevel }) }}
                <template v-if="hero.evolutions?.length"> · {{ t.heroes.evolutions }}</template>
                <template v-else-if="hero.canAscend"> · {{ t.heroes.ascensionBadge }}</template>
              </div>
            </div>
          </div>
          <p class="text-xs text-muted">{{ t.heroes.roles[hero.role].hint }}</p>
          <dl class="grid gap-y-1 text-sm">
            <div v-for="stat in stats" :key="stat.key" class="flex items-center justify-between gap-2">
              <dt class="flex items-center gap-1.5 text-muted">
                <UIcon :name="stat.icon" class="size-4" :class="stat.color" />{{ t.heroes.stats[stat.key] }}
              </dt>
              <dd class="whitespace-nowrap tabular-nums">
                {{ hero.first[stat.key] }}<template v-if="stat.key !== 'speed'"> → {{ hero.last[stat.key] }}</template>
              </dd>
            </div>
          </dl>
          <div class="mt-auto flex flex-col gap-1.5 rounded-lg border border-default/70 bg-elevated/40 p-2.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-highlighted">
                {{ ROLE_PASSIVES[hero.role].name[locale] }}
              </span>
              <UBadge
                v-if="hero.evolutions?.length || hero.canAscend"
                size="xs"
                :color="ROLE_META[hero.role].color"
                variant="soft"
              >
                {{ t.heroes.passiveTier }} {{ formatPassiveTierLabel(passiveTierForStage(hero, stageOf(hero.id))) }}
              </UBadge>
            </div>
            <div class="text-muted">
              <span class="font-medium text-default">{{ t.heroes.passiveBattle }}:</span>
              {{ ROLE_PASSIVES[hero.role].combat1v1(passiveTierForStage(hero, stageOf(hero.id)), locale) }}
            </div>
            <div class="text-muted">
              <span class="font-medium text-default">{{ t.heroes.passiveRaid }}:</span>
              {{ ROLE_PASSIVES[hero.role].combatRaid(passiveTierForStage(hero, stageOf(hero.id)), locale) }}
            </div>
            <div class="text-muted">
              <span class="font-medium text-default">{{ t.heroes.passiveBonus }}:</span>
              {{ ROLE_PASSIVES[hero.role].nonCombat[locale] }}
            </div>
          </div>
        </div>
      </UCard>
    </div>

    <section v-if="upcomingHeroes.length" class="flex flex-col gap-3 pt-2">
      <div class="flex flex-col gap-1">
        <div class="flex items-center gap-2">
          <h2 class="text-xl font-semibold text-highlighted">{{ t.heroes.soonTitle }}</h2>
          <UBadge color="neutral" variant="subtle">{{ upcomingHeroes.length }}</UBadge>
        </div>
        <p class="text-sm text-muted">{{ t.heroes.soonLead }}</p>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 *:h-full">
        <UCard v-for="hero in upcomingHeroes" :key="hero.id" class="border-dashed opacity-85">
          <div class="flex items-center gap-3">
            <div class="relative size-16 shrink-0 overflow-hidden rounded-lg bg-elevated/60">
              <div
                class="size-full scale-125 brightness-0 invert opacity-25"
                :style="buildPortraitStyle(hero)"
                aria-hidden="true"
              />
              <span class="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-default/90">
                <UIcon name="i-lucide-lock" class="size-3 text-muted" />
              </span>
            </div>
            <div class="min-w-0">
              <div class="truncate text-sm font-semibold text-highlighted">{{ t.heroes.soonMystery }}</div>
              <div class="mt-1 flex flex-wrap items-center gap-1">
                <UBadge color="neutral" variant="soft" size="sm">{{ t.heroes.soonBadge }}</UBadge>
                <UBadge :color="ROLE_META[hero.role].color" variant="subtle" size="sm" :icon="ROLE_META[hero.role].icon">
                  {{ t.heroes.roles[hero.role].label }}
                </UBadge>
              </div>
              <div v-if="hero.evolutions?.length" class="mt-1 text-xs text-muted">{{ t.heroes.evolutions }}</div>
            </div>
          </div>
        </UCard>
      </div>
    </section>
  </div>
</template>
