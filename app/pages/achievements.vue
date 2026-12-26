<script setup lang="ts">
// Публичный каталог ачивок и рангов уровней: все 23 категории с порогами и ступенями, плюс отдельная вкладка рангов.
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_RARITY_STEPS,
  ACHIEVEMENTS_WITH_OWN_ALERT,
  achievementArtPath,
  achievementRarity,
  type AchievementCategory,
} from '#shared/achievements';
import { HEROES } from '#shared/heroes';
import { TOWER_CONQUEROR_TITLE } from '#shared/tower';
import {
  achievementAccent,
  achievementRarityLabel,
  groupedAchievements,
  type AchievementGroupId,
} from '~/utils/achievements';
import { choiceProps } from '~/utils/adminUi';
import { MAX_ICON_TIER, RANK_BADGES, SPECIAL_RANKS, TITLE_CONFIG } from '~/utils/chat/ranks';

definePageMeta({ layout: 'site' });
const { t, fill, plural, num } = useSiteI18n();
const copy = computed(() => t.value.achievementsCatalog);
useHead({ title: () => copy.value.title });

const route = useRoute();
const router = useRouter();

const tabs = computed(() => [
  { label: copy.value.tabs.achievements, icon: 'i-lucide-award', value: 'achievements', badge: ACHIEVEMENT_CATEGORIES.length },
  { label: copy.value.tabs.ranks, icon: 'i-lucide-shield', value: 'ranks', badge: TITLE_CONFIG.length },
]);

const tab = computed({
  get: () => (route.query.tab === 'ranks' ? 'ranks' : 'achievements'),
  set: (value: string) => {
    void router.replace({ query: { ...route.query, tab: value === 'achievements' ? undefined : value } });
  },
});

const allGroups = groupedAchievements(ACHIEVEMENT_CATEGORIES);
const groupFilter = ref<'all' | AchievementGroupId>('all');
const visibleGroups = computed(() =>
  groupFilter.value === 'all' ? allGroups : allGroups.filter((group) => group.id === groupFilter.value),
);

const totalTiers = ACHIEVEMENT_CATEGORIES.reduce((sum, category) => sum + category.thresholds.length, 0);
const RARITIES = [1, 2, 3, 4, 5] as const;

const tierItems = (category: AchievementCategory) =>
  category.thresholds.map((threshold, index) => {
    const level = index + 1;
    const rarity = achievementRarity(level, category.thresholds.length);
    const req = category.requirements?.[index];
    return {
      level,
      threshold,
      rarity,
      art: achievementArtPath(category, level),
      accent: achievementAccent(rarity),
      rarityLabel: achievementRarityLabel(rarity),
      reqParts: req
        ? fill(t.value.achievements.squadTier, { heroes: req.heroes, floor: req.floor }).split(', ')
        : null,
      future: req ? req.heroes > HEROES.length : false,
    };
  });

const tierGridClass = (count: number): string => {
  if (count > 6) return 'grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-6';
  if (count === 6) return 'grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6';
  if (count <= 3) return 'grid-cols-2 sm:grid-cols-3';
  if (count === 4) return 'grid-cols-2 sm:grid-cols-4';
  return 'grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5';
};

const rankRange = (minLvl: number, maxLvl: number): string =>
  maxLvl === Infinity
    ? fill(copy.value.levelFrom, { min: minLvl })
    : fill(copy.value.levelRange, { min: minLvl, max: maxLvl });

const specialRanks = computed(() => [
  { id: 'broadcaster', ...SPECIAL_RANKS.BROADCASTER, role: copy.value.specialBroadcaster },
  { id: 'bot', ...SPECIAL_RANKS.BOT, role: copy.value.specialBot },
]);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1.5">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ copy.title }}</h1>
      <p class="max-w-2xl text-sm leading-relaxed text-muted">{{ copy.subtitle }}</p>
    </div>

    <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4 *:h-full">
      <AdminStatTile :label="copy.stats.categories" :value="num(ACHIEVEMENT_CATEGORIES.length)" />
      <AdminStatTile :label="copy.stats.tiers" :value="num(totalTiers)" />
      <AdminStatTile :label="copy.stats.rarities" :value="num(ACHIEVEMENT_RARITY_STEPS)" />
      <AdminStatTile :label="copy.stats.ranks" :value="num(TITLE_CONFIG.length)" />
    </dl>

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

    <template v-if="tab === 'achievements'">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-wrap items-center gap-2" role="group" :aria-label="copy.filterAria">
          <UButton
            size="md"
            v-bind="choiceProps(groupFilter === 'all')"
            @click="groupFilter = 'all'"
          >
            {{ copy.filterAll }}
          </UButton>
          <UButton
            v-for="group in allGroups"
            :key="group.id"
            size="md"
            :icon="group.icon"
            v-bind="choiceProps(groupFilter === group.id)"
            @click="groupFilter = group.id"
          >
            {{ copy.groups[group.id] }}
          </UButton>
        </div>

        <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-muted">
          <span>{{ copy.rarityLegend }}</span>
          <span
            v-for="rarity in RARITIES"
            :key="rarity"
            class="inline-flex items-center gap-1.5 font-medium capitalize"
            :style="{ color: achievementAccent(rarity) }"
          >
            <span class="size-2.5 rounded-full" :style="{ backgroundColor: achievementAccent(rarity) }" aria-hidden="true" />
            {{ achievementRarityLabel(rarity) }}
          </span>
        </div>
      </div>

      <section v-for="group in visibleGroups" :key="group.id" class="mt-2 flex flex-col gap-3.5">
        <div class="flex items-center gap-2.5">
          <UIcon :name="group.icon" class="size-5 shrink-0 text-primary" />
          <h2 class="text-xl font-semibold text-highlighted">{{ copy.groups[group.id] }}</h2>
          <UBadge color="neutral" variant="subtle" size="md" class="tabular-nums">{{ group.items.length }}</UBadge>
        </div>

        <div class="grid gap-4 lg:grid-cols-2 *:h-full">
          <UCard
            v-for="category in group.items"
            :key="category.id"
            :class="category.thresholds.length > 6 && 'lg:col-span-2'"
          >
            <template #header>
              <div class="flex flex-wrap items-start justify-between gap-2.5">
                <div class="min-w-0">
                  <h3 class="text-base font-semibold text-highlighted">{{ category.title }}</h3>
                  <p class="mt-0.5 text-sm text-muted">{{ category.unit }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <UBadge
                    v-if="ACHIEVEMENTS_WITH_OWN_ALERT.includes(category.id)"
                    color="neutral"
                    variant="outline"
                    size="md"
                  >
                    {{ copy.ownAlertHint }}
                  </UBadge>
                  <UBadge color="neutral" variant="subtle" size="md" class="tabular-nums">
                    {{ fill(plural(category.thresholds.length, copy.tiersCount), { n: category.thresholds.length }) }}
                  </UBadge>
                </div>
              </div>
            </template>

            <ul class="grid gap-x-3 gap-y-5" :class="tierGridClass(category.thresholds.length)">
              <li
                v-for="tier in tierItems(category)"
                :key="tier.level"
                class="flex flex-col items-center gap-1.5 text-center"
              >
                <div
                  class="size-18 shrink-0 sm:size-20"
                  :class="tier.future && 'opacity-70'"
                >
                  <img
                    v-if="tier.art"
                    :src="tier.art"
                    :alt="`${category.title} — ${tier.threshold}`"
                    class="size-full object-contain"
                    draggable="false"
                  />
                  <AchievementIcon
                    v-else
                    :category="category.id"
                    :rarity="tier.rarity"
                    class="size-full"
                  />
                </div>
                <span class="font-mono text-sm leading-tight font-semibold text-highlighted tabular-nums">
                  {{ tier.reqParts ? `#${tier.level}` : num(tier.threshold) }}
                </span>
                <span
                  v-if="tier.reqParts"
                  class="flex flex-col items-center text-xs leading-tight text-default"
                >
                  <span v-for="part in tier.reqParts" :key="part" class="whitespace-nowrap">{{ part }}</span>
                </span>
                <span
                  class="text-xs leading-none font-medium capitalize"
                  :style="{ color: tier.accent }"
                >
                  {{ tier.rarityLabel }}
                </span>
                <span v-if="tier.future" class="text-xs leading-tight text-muted">
                  {{ copy.futureTier }}
                </span>
              </li>
            </ul>
          </UCard>
        </div>
      </section>
    </template>

    <template v-else>
      <UCard>
        <template #header>
          <div class="flex flex-col gap-1">
            <h2 class="text-lg font-semibold text-highlighted">{{ copy.ranksTitle }}</h2>
            <p class="text-sm text-muted">{{ copy.ranksSubtitle }}</p>
          </div>
        </template>

        <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <li
            v-for="rank in TITLE_CONFIG"
            :key="rank.rankTitle"
            class="flex items-center gap-3 rounded-lg bg-elevated/40 px-3.5 py-3"
          >
            <component
              :is="RANK_BADGES[Math.min(rank.tier, MAX_ICON_TIER)]"
              class="size-12 shrink-0"
              aria-hidden="true"
            />
            <div class="min-w-0 flex-1">
              <div
                class="truncate bg-clip-text text-sm font-bold tracking-wide text-transparent"
                :style="{ backgroundImage: rank.gradient }"
              >
                {{ rank.rankTitle }}
              </div>
              <div class="mt-0.5 font-mono text-xs text-muted tabular-nums">
                {{ rankRange(rank.minLvl, rank.maxLvl) }}
              </div>
            </div>
          </li>
        </ul>

        <div class="mt-6 border-t border-default pt-5">
          <h3 class="mb-3 text-base font-semibold text-highlighted">{{ copy.specialRanksTitle }}</h3>
          <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <li
              v-for="rank in specialRanks"
              :key="rank.id"
              class="flex items-center gap-3 rounded-lg bg-elevated/40 px-3.5 py-3"
            >
              <component
                :is="RANK_BADGES[Math.min(rank.tier, MAX_ICON_TIER)]"
                class="size-12 shrink-0"
                aria-hidden="true"
              />
              <div class="min-w-0 flex-1">
                <div
                  class="truncate bg-clip-text text-sm font-bold tracking-wide text-transparent"
                  :style="{ backgroundImage: rank.gradient }"
                >
                  {{ rank.rankTitle }}
                </div>
                <div class="mt-0.5 text-xs text-muted">{{ rank.role }}</div>
              </div>
            </li>
          </ul>
        </div>

        <div class="mt-6 border-t border-default pt-5">
          <h3 class="mb-3 text-base font-semibold text-highlighted">{{ copy.titlesTitle }}</h3>
          <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <li class="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3.5 py-3">
              <div class="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-2xl" aria-hidden="true">
                👑
              </div>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-bold tracking-wide text-amber-400 uppercase">
                  {{ TOWER_CONQUEROR_TITLE }}
                </div>
                <div class="mt-0.5 text-xs text-muted">{{ copy.towerConquerorDesc }}</div>
              </div>
            </li>
          </ul>
        </div>
      </UCard>
    </template>
  </div>
</template>
