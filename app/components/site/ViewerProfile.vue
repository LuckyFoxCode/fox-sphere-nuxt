<script setup lang="ts">
// Профиль зрителя для сайта: шапка с уровнем, главные числа и вкладки (ачивки, герои, стрики). Только то, что
// отдаёт публичный API; историю монет показывает лишь «Мой профиль». Общий для /u/<ник> и /me.
import { isTowerConqueror, TOWER_CONQUEROR_TITLE } from '#shared/tower';
import type { PublicViewerProfile } from '#shared/viewerSite';
import type { AdminCoinRecord } from '#shared/viewers';
import { getLevelRange } from '#shared/xp';
import { getRankConfigByLevel } from '~/utils/chat/rankTitles';
import { formatDateIn } from '~/utils/siteFormat';

// history — операции с монетами: есть только на «Моём профиле», у чужих её нет, и вкладка «Монеты» не показывается.
// Слот `settings` (тоже только «Мой профиль») добавляет последнюю вкладку «Настройки».
const props = withDefaults(
  defineProps<{ profile: PublicViewerProfile; history?: readonly AdminCoinRecord[]; headingTag?: 'h1' | 'h2' }>(),
  { headingTag: 'h1' },
);
const slots = useSlots();
const { t, locale, fill, plural, num } = useSiteI18n();

const level = computed(() => {
  const { lvl, xp } = props.profile.viewer;
  const { startXp, maxXp } = getLevelRange(lvl);
  const size = maxXp - startXp;
  return { done: Math.min(Math.max(xp - startXp, 0), size), size, rank: getRankConfigByLevel(lvl).rankTitle };
});

const rouletteNet = computed(() => props.profile.totalWin - props.profile.totalLoss);
const signed = (value: number): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${num(Math.abs(value))}`;

const secondary = computed<[string, number][]>(() => [
  [t.value.profile.totalXp, props.profile.viewer.xp],
  [t.value.profile.xpWeek, props.profile.xpThisWeek],
  [t.value.profile.bestStreak, props.profile.counters.bestStreak],
  [t.value.profile.goldenBeers, props.profile.goldenBeers],
]);

const tabs = computed(() => [
  ...(props.history ? [{ label: t.value.profile.tabs.coins, icon: 'i-lucide-coins', value: 'coins', badge: props.history.length }] : []),
  { label: t.value.profile.tabs.achievements, icon: 'i-lucide-award', value: 'achievements' },
  { label: t.value.profile.tabs.heroes, icon: 'i-lucide-swords', value: 'heroes', badge: props.profile.heroes.length },
  { label: t.value.profile.tabs.streaks, icon: 'i-lucide-flame', value: 'streaks', badge: props.profile.streaks.length },
  ...(slots.settings ? [{ label: t.value.profile.tabs.settings, icon: 'i-lucide-settings', value: 'settings' }] : []),
]);
// Вкладка живёт в адресе (?tab=), как в админке: ссылку можно переслать, обновление страницы её не сбрасывает
const route = useRoute();
const router = useRouter();
const tab = computed({
  get: () => {
    const asked = String(route.query.tab ?? '');
    return tabs.value.some((item) => item.value === asked) ? asked : tabs.value[0]!.value;
  },
  set: (value: string) => {
    void router.replace({ query: { ...route.query, tab: value } });
  },
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <UCard>
      <div class="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div class="flex min-w-0 items-center gap-4">
          <ViewerAvatar :src="profile.avatar" :name="profile.viewer.username" :alt="fill(t.profile.avatarAlt, { name: profile.viewer.username })" />
          <div class="min-w-0">
            <component :is="headingTag" class="truncate text-3xl font-semibold text-highlighted">{{ profile.viewer.username }}</component>
            <div class="mt-1 flex flex-wrap items-center gap-1.5">
              <AdminViewerBadges :viewer="profile.viewer" />
              <UBadge v-if="isTowerConqueror(profile.counters.towerFloor)" color="warning" variant="subtle">
                👑 {{ TOWER_CONQUEROR_TITLE }}
              </UBadge>
            </div>
          </div>
        </div>
        <div class="min-w-0 flex-1 lg:ml-auto lg:w-96 lg:flex-none">
          <div class="text-lg font-semibold whitespace-nowrap text-highlighted">
            {{ fill(t.profile.level, { n: profile.viewer.lvl, rank: level.rank }) }}
          </div>
          <UProgress class="my-2" :model-value="level.done" :max="level.size" />
          <div class="text-sm text-muted tabular-nums">
            {{ fill(t.profile.toNext, { done: num(level.done), size: num(level.size) }) }}
          </div>
        </div>
      </div>
      <p class="mt-4 border-t border-default pt-3 text-sm text-muted">{{ fill(t.profile.inBase, { date: formatDateIn(locale, profile.createdAt) }) }}</p>
    </UCard>

    <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <AdminStatTile :label="t.profile.coinsNow" :value="num(profile.viewer.coins)" />
      <AdminStatTile
        :label="t.profile.rouletteNet"
        :value="signed(rouletteNet)"
        :tone="rouletteNet > 0 ? 'success' : rouletteNet < 0 ? 'error' : undefined"
        :hint="fill(plural(profile.spinsCount, t.profile.spins), { n: num(profile.spinsCount) })"
      />
      <AdminStatTile :label="t.profile.won" :value="num(profile.totalWin)" />
      <AdminStatTile :label="t.profile.lost" :value="num(profile.totalLoss)" />
    </dl>

    <dl class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
      <div v-for="[label, value] in secondary" :key="label" class="flex gap-1.5">
        <dt>{{ label }}:</dt>
        <dd class="font-semibold text-highlighted tabular-nums">{{ num(value) }}</dd>
      </div>
    </dl>

    <UTabs
      v-model="tab"
      :items="tabs"
      :content="false"
      variant="link"
      :ui="{
        root: 'w-full max-w-full items-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        list: 'w-fit',
        trigger: 'grow-0 shrink-0 px-2.5 sm:px-4',
      }"
    />

    <ViewerCoins v-if="tab === 'coins' && history" :history="history" :coins="profile.viewer.coins" :locale="locale" />
    <AdminViewerAchievements v-else-if="tab === 'achievements'" :counters="profile.counters" :locale="locale" />
    <AdminViewerHeroes v-else-if="tab === 'heroes'" :heroes="profile.heroes" :locale="locale" />
    <slot v-else-if="tab === 'settings'" name="settings" />
    <UCard v-else>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">{{ t.profile.streaksTitle }}</h2>
      </template>
      <ul v-if="profile.streaks.length" class="max-h-96 divide-y divide-default overflow-y-auto">
        <li v-for="streak in profile.streaks" :key="streak.value" class="flex justify-between gap-3 py-2">
          <span class="font-semibold tabular-nums">{{ fill(t.profile.streakRow, { n: streak.value }) }}</span>
          <span class="text-sm text-muted">{{ formatDateIn(locale, streak.createdAt) }}</span>
        </li>
      </ul>
      <p v-else class="text-sm text-muted">{{ t.profile.noStreaks }}</p>
    </UCard>
  </div>
</template>
