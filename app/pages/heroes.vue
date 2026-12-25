<script setup lang="ts">
// Герои и магазин: открытые герои с классами, ценами/доступом и характеристиками по уровням.
import { getHeroStats, getReleasedHeroes, type HeroRole } from '#shared/heroes';
import { FRUIT_PRICE_PER_LEVEL, fruitPrice } from '#shared/tower';
import { buildPortraitStyle } from '~/utils/heroPortrait';

definePageMeta({ layout: 'site' });
const { t, fill } = useSiteI18n();
useHead({ title: () => t.value.heroes.title });

const { info, load } = usePublicInfo();
onMounted(load);
const prefix = computed(() => info.value?.prefix ?? '!');

const heroes = getReleasedHeroes().map((hero) => ({
  ...hero,
  first: getHeroStats(hero.id, 1),
  last: getHeroStats(hero.id, hero.maxLevel),
}));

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
        <li>{{ t.heroes.xp }}</li>
      </ul>
    </UCard>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 *:h-full">
      <UCard v-for="hero in heroes" :id="hero.id" :key="hero.id" class="scroll-mt-24">
        <div class="flex flex-col gap-3">
          <div class="flex items-center gap-3">
            <!-- Увеличено: на листе героя вокруг фигуры много пустого поля -->
            <div class="size-20 shrink-0 overflow-hidden rounded-lg bg-elevated/50">
              <div class="size-full scale-175" :style="buildPortraitStyle(hero)" role="img" :aria-label="hero.name" />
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
        </div>
      </UCard>
    </div>
  </div>
</template>
