<script setup lang="ts">
// Герои и магазин: открытые герои с классами, ценами/доступом, переключателем скинов/возвышения, вкладкой классов и тизером будущих.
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

const route = useRoute();
const router = useRouter();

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

const CLASS_ORDER: readonly HeroRole[] = ['fighter', 'tank', 'assassin', 'mage', 'ranger'];
const PASSIVE_TIERS: readonly PassiveTier[] = [1, 2, 3];

const tabs = computed(() => [
  { label: t.value.heroes.tabs.heroes, icon: 'i-lucide-users', value: 'heroes', badge: heroes.value.length },
  { label: t.value.heroes.tabs.classes, icon: 'i-lucide-sparkles', value: 'classes', badge: CLASS_ORDER.length },
]);

const tab = computed({
  get: () => (route.query.tab === 'classes' ? 'classes' : 'heroes'),
  set: (value: string) => {
    void router.replace({ query: { ...route.query, tab: value === 'heroes' ? undefined : value } });
  },
});

const openClassGuide = async (role: HeroRole) => {
  tab.value = 'classes';
  await nextTick();
  if (import.meta.client) {
    document.getElementById(`class-${role}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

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

const ROLE_META: Record<
  HeroRole,
  { icon: string; passiveIcon: string; color: 'info' | 'error' | 'warning' | 'secondary' | 'success'; tint: string }
> = {
  tank: {
    icon: 'i-lucide-shield',
    passiveIcon: 'i-lucide-shield-alert',
    color: 'info',
    tint: 'bg-info/15 text-info ring-info/30',
  },
  assassin: {
    icon: 'i-lucide-swords',
    passiveIcon: 'i-lucide-zap',
    color: 'error',
    tint: 'bg-error/15 text-error ring-error/30',
  },
  fighter: {
    icon: 'i-lucide-sword',
    passiveIcon: 'i-lucide-flame',
    color: 'warning',
    tint: 'bg-warning/15 text-warning ring-warning/30',
  },
  mage: {
    icon: 'i-lucide-sparkles',
    passiveIcon: 'i-lucide-wand-sparkles',
    color: 'secondary',
    tint: 'bg-secondary/15 text-secondary ring-secondary/30',
  },
  ranger: {
    icon: 'i-lucide-crosshair',
    passiveIcon: 'i-lucide-target',
    color: 'success',
    tint: 'bg-success/15 text-success ring-success/30',
  },
};

const SYNERGY_ICON: Record<string, string> = {
  raid: 'i-lucide-flame',
  tower: 'i-lucide-swords',
  farm: 'i-lucide-coins',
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
    <div class="flex flex-col gap-1.5">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.heroes.title }}</h1>
      <p class="text-sm text-muted sm:text-base">{{ t.heroes.intro }}</p>
    </div>

    <UTabs
      v-model="tab"
      :items="tabs"
      :content="false"
      variant="link"
      :ui="{
        root: 'w-full max-w-full items-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        list: 'w-fit',
        trigger: 'grow-0 shrink-0 px-3 sm:px-4',
      }"
    />

    <template v-if="tab === 'heroes'">
      <UCard>
        <template #header>
          <h2 class="text-lg font-semibold text-highlighted">{{ t.heroes.howTitle }}</h2>
        </template>
        <ul class="list-disc space-y-2 pl-5 text-sm leading-relaxed text-default">
          <li>
            <code class="rounded bg-elevated px-1.5 py-0.5 text-xs font-medium text-highlighted">{{ prefix }}shop</code>
            {{ t.heroes.shop }}
          </li>
          <li>
            <code class="rounded bg-elevated px-1.5 py-0.5 text-xs font-medium text-highlighted">{{ prefix }}buy hero &lt;{{ t.heroes.name }}&gt;</code>
            {{ t.heroes.buyHero }}
            <code class="rounded bg-elevated px-1.5 py-0.5 text-xs font-medium text-highlighted">{{ prefix }}use hero &lt;{{ t.heroes.name }}&gt;</code>
            {{ t.heroes.useHero }}
          </li>
          <li>
            <code class="rounded bg-elevated px-1.5 py-0.5 text-xs font-medium text-highlighted">{{ prefix }}buy fruit</code>{{ fill(t.heroes.fruit, { price: FRUIT_PRICE_PER_LEVEL, first: fruitPrice(1), second: fruitPrice(2) }) }}
          </li>
          <li>
            <code class="rounded bg-elevated px-1.5 py-0.5 text-xs font-medium text-highlighted">{{ prefix }}use skin &lt;1|2|3|auto&gt;</code>
            {{ t.heroes.skin }}
          </li>
          <li>
            <code class="rounded bg-elevated px-1.5 py-0.5 text-xs font-medium text-highlighted">{{ prefix }}ascend</code>
            {{ fill(t.heroes.ascend, { c1: HERO_ASCENSION_COSTS[1], c2: HERO_ASCENSION_COSTS[2] }) }}
          </li>
          <li>{{ t.heroes.xp }}</li>
        </ul>
      </UCard>

      <div class="grid gap-5 lg:grid-cols-2 *:h-full">
        <UCard
          v-for="hero in heroes"
          :id="hero.id"
          :key="hero.id"
          class="scroll-mt-24"
          :ui="{ root: 'flex flex-col', body: 'flex flex-1 flex-col gap-4' }"
        >
          <div class="flex items-start gap-4">
            <!-- Увеличено: у стартовых (front.webp) вокруг фигуры много пустого поля, у новых (idle.webp) фигура крупнее -->
            <div class="size-20 shrink-0 overflow-hidden rounded-xl border border-default/70 bg-elevated/60">
              <div
                class="size-full"
                :class="hero.portrait ? 'scale-165' : 'scale-125'"
                :style="buildPortraitStyle(hero, skinKeyForStage(hero, stageOf(hero.id)))"
                role="img"
                :aria-label="hero.name"
              />
            </div>

            <div class="flex min-w-0 flex-1 flex-col gap-1.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="truncate text-xl font-semibold text-highlighted">{{ hero.name }}</h3>

                <div
                  v-if="hero.evolutions?.length"
                  class="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-default bg-elevated/60 p-0.5"
                  role="group"
                  :aria-label="hero.name"
                >
                  <button
                    v-for="(lv, idx) in stageLevelsOf(hero)"
                    :key="lv"
                    type="button"
                    class="flex h-7 min-w-8 items-center justify-center rounded-md px-2 text-sm font-semibold tabular-nums transition-colors"
                    :class="
                      stageOf(hero.id) === idx + 1
                        ? 'bg-primary/20 text-primary ring-1 ring-primary/40'
                        : 'text-muted hover:text-highlighted'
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
                  class="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-default bg-elevated/60 p-0.5"
                  role="group"
                  :aria-label="hero.name"
                >
                  <button
                    v-for="tier in ([0, 1, 2] as const)"
                    :key="tier"
                    type="button"
                    class="flex h-7 min-w-9 items-center justify-center rounded-md px-2 text-sm font-semibold tabular-nums transition-colors"
                    :class="
                      ascensionOf(hero) === tier
                        ? 'bg-warning/20 text-warning ring-1 ring-warning/40'
                        : 'text-muted hover:text-highlighted'
                    "
                    :aria-pressed="ascensionOf(hero) === tier"
                    :title="tier === 0 ? 'Lv 50' : tier === 1 ? `★ (${HERO_ASCENSION_COSTS[1]})` : `★★ (${HERO_ASCENSION_COSTS[2]})`"
                    @click="previewAscension[hero.id] = tier"
                  >
                    {{ tier === 0 ? '50' : '★'.repeat(tier) }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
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

              <p class="text-sm text-muted">
                {{ fill(t.heroes.levels, { n: hero.maxLevel }) }}
                <template v-if="hero.evolutions?.length"> · {{ t.heroes.evolutions }}</template>
                <template v-else-if="hero.canAscend"> · {{ t.heroes.ascensionBadge }}</template>
              </p>
            </div>
          </div>

          <p class="text-sm leading-relaxed text-default/85">
            {{ t.heroes.roles[hero.role].hint }}
          </p>

          <dl class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div
              v-for="stat in stats"
              :key="stat.key"
              class="flex items-center justify-between gap-2 rounded-lg border border-default/60 bg-elevated/35 px-3 py-2 text-sm"
            >
              <dt class="flex items-center gap-2 text-muted">
                <UIcon :name="stat.icon" class="size-4 shrink-0" :class="stat.color" />
                {{ t.heroes.stats[stat.key] }}
              </dt>
              <dd class="whitespace-nowrap font-semibold text-highlighted tabular-nums">
                {{ hero.first[stat.key] }}<template v-if="stat.key !== 'speed'"><span class="mx-1 font-normal text-muted">→</span>{{ hero.last[stat.key] }}</template>
              </dd>
            </div>
          </dl>

          <div class="mt-auto flex flex-1 flex-col gap-2.5 rounded-xl border border-default/70 bg-elevated/45 p-3 text-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-default/60 pb-2">
              <div class="flex items-center gap-2">
                <UIcon :name="ROLE_META[hero.role].passiveIcon" class="size-4 shrink-0 text-highlighted" />
                <span class="font-semibold text-highlighted">
                  {{ ROLE_PASSIVES[hero.role].name[locale] }}
                </span>
                <UBadge
                  v-if="hero.evolutions?.length || hero.canAscend"
                  size="sm"
                  :color="ROLE_META[hero.role].color"
                  variant="soft"
                >
                  {{ t.heroes.passiveTier }} {{ formatPassiveTierLabel(passiveTierForStage(hero, stageOf(hero.id))) }}
                </UBadge>
              </div>
              <button
                type="button"
                class="inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-highlighted"
                @click="openClassGuide(hero.role)"
              >
                {{ t.heroes.passiveMore }}
                <UIcon name="i-lucide-arrow-right" class="size-3.5" />
              </button>
            </div>

            <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div class="flex flex-col gap-0.5">
                <span class="inline-flex items-center gap-1.5 text-xs text-muted">
                  <UIcon name="i-lucide-swords" class="size-3.5 shrink-0" />
                  {{ t.heroes.passiveBattle }}
                </span>
                <span class="font-medium text-default tabular-nums">
                  {{ ROLE_PASSIVES[hero.role].short1v1(passiveTierForStage(hero, stageOf(hero.id)), locale) }}
                </span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="inline-flex items-center gap-1.5 text-xs text-muted">
                  <UIcon name="i-lucide-flame" class="size-3.5 shrink-0" />
                  {{ t.heroes.passiveRaid }}
                </span>
                <span class="font-medium text-default tabular-nums">
                  {{ ROLE_PASSIVES[hero.role].shortRaid(passiveTierForStage(hero, stageOf(hero.id)), locale) }}
                </span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="inline-flex items-center gap-1.5 text-xs text-muted">
                  <UIcon name="i-lucide-sparkles" class="size-3.5 shrink-0" />
                  {{ t.heroes.passiveBonus }}
                </span>
                <span class="font-medium text-default">
                  {{ ROLE_PASSIVES[hero.role].shortNonCombat[locale] }}
                </span>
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

        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 *:h-full">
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
                <div class="mt-1 flex flex-wrap items-center gap-1.5">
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
    </template>

    <template v-else>
      <p class="max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
        {{ t.heroes.classesGuide.intro }}
      </p>

      <div class="grid gap-5 lg:grid-cols-2 *:h-full">
        <UCard
          v-for="role in CLASS_ORDER"
          :id="`class-${role}`"
          :key="role"
          class="scroll-mt-24"
          :ui="{ root: 'flex flex-col', body: 'flex flex-1 flex-col gap-4' }"
        >
          <div class="flex items-start gap-3.5">
            <span
              class="flex size-11 shrink-0 items-center justify-center rounded-xl ring-1"
              :class="ROLE_META[role].tint"
            >
              <UIcon :name="ROLE_META[role].passiveIcon" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-lg font-semibold text-highlighted">{{ ROLE_PASSIVES[role].name[locale] }}</h2>
                <UBadge :color="ROLE_META[role].color" variant="subtle" :icon="ROLE_META[role].icon">
                  {{ t.heroes.roles[role].label }}
                </UBadge>
              </div>
              <p class="mt-1 text-sm text-muted">{{ t.heroes.roles[role].hint }}</p>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <div
              v-for="tier in PASSIVE_TIERS"
              :key="tier"
              class="rounded-lg border border-default/60 bg-elevated/35 p-3 text-sm"
            >
              <div class="mb-2 flex items-center gap-2">
                <UBadge size="sm" :color="ROLE_META[role].color" variant="soft">
                  {{ t.heroes.passiveTier }} {{ formatPassiveTierLabel(tier) }}
                </UBadge>
              </div>
              <dl class="flex flex-col gap-1.5">
                <div class="grid grid-cols-1 gap-0.5 sm:grid-cols-[9rem_1fr] sm:items-baseline sm:gap-3">
                  <dt class="inline-flex items-center gap-1.5 font-medium text-muted">
                    <UIcon name="i-lucide-swords" class="size-3.5 shrink-0" />
                    {{ t.heroes.passiveBattle }}
                  </dt>
                  <dd class="text-default">{{ ROLE_PASSIVES[role].combat1v1(tier, locale) }}</dd>
                </div>
                <div class="grid grid-cols-1 gap-0.5 sm:grid-cols-[9rem_1fr] sm:items-baseline sm:gap-3">
                  <dt class="inline-flex items-center gap-1.5 font-medium text-muted">
                    <UIcon name="i-lucide-flame" class="size-3.5 shrink-0" />
                    {{ t.heroes.passiveRaid }}
                  </dt>
                  <dd class="text-default">{{ ROLE_PASSIVES[role].combatRaid(tier, locale) }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div class="mt-auto flex items-start gap-2.5 rounded-xl border border-default/70 bg-elevated/45 px-3.5 py-2.5 text-sm">
            <UIcon name="i-lucide-sparkles" class="mt-0.5 size-4 shrink-0 text-primary" />
            <div class="text-default">
              <span class="font-medium text-muted">{{ t.heroes.passiveBonus }}:</span>
              {{ ROLE_PASSIVES[role].nonCombat[locale] }}
            </div>
          </div>
        </UCard>
      </div>

      <UCard>
        <template #header>
          <h2 class="text-lg font-semibold text-highlighted">{{ t.heroes.classesGuide.tiersTitle }}</h2>
        </template>
        <ul class="list-disc space-y-2 pl-5 text-sm leading-relaxed text-default">
          <li v-for="(item, index) in t.heroes.classesGuide.tiersItems" :key="index">
            {{ fill(item, { cmd: `${prefix}ascend` }) }}
          </li>
        </ul>
      </UCard>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-highlighted">{{ t.heroes.classesGuide.synergiesTitle }}</h2>
        <div class="grid gap-4 md:grid-cols-3 *:h-full">
          <UCard
            v-for="item in t.heroes.classesGuide.synergies"
            :key="item.id"
            :ui="{ root: 'flex flex-col', body: 'flex flex-1 flex-col gap-2.5' }"
          >
            <div class="flex items-center gap-2.5">
              <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                <UIcon :name="SYNERGY_ICON[item.id] ?? 'i-lucide-sparkles'" class="size-4" />
              </span>
              <h3 class="text-base font-semibold text-highlighted">{{ item.title }}</h3>
            </div>
            <p class="text-sm leading-relaxed text-default/90">{{ item.text }}</p>
          </UCard>
        </div>
      </section>
    </template>
  </div>
</template>
