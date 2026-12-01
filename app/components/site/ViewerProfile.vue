<script setup lang="ts">
// Профиль зрителя для сайта: шапка с уровнем, главные числа и вкладки (ачивки, герои, стрики). Только то, что
// отдаёт публичный API; историю монет показывает лишь «Мой профиль». Общий для /u/<ник> и /me.
import type { PublicViewerProfile } from '#shared/viewerSite';
import type { AdminCoinRecord } from '#shared/viewers';
import { getLevelRange } from '#shared/xp';
import { getRankConfigByLevel } from '~/utils/chat/ranks';

// history — операции с монетами: есть только на «Моём профиле», у чужих её нет, и вкладка «Монеты» не показывается.
// Слот `settings` (тоже только «Мой профиль») добавляет последнюю вкладку «Настройки».
const props = defineProps<{ profile: PublicViewerProfile; history?: readonly AdminCoinRecord[] }>();
const slots = useSlots();

const level = computed(() => {
  const { lvl, xp } = props.profile.viewer;
  const { startXp, maxXp } = getLevelRange(lvl);
  const size = maxXp - startXp;
  return { done: Math.min(Math.max(xp - startXp, 0), size), size, rank: getRankConfigByLevel(lvl).rankTitle };
});

const rouletteNet = computed(() => props.profile.totalWin - props.profile.totalLoss);
const signed = (value: number): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value))}`;

const secondary = computed<[string, number][]>(() => [
  ['Всего XP', props.profile.viewer.xp],
  ['XP за неделю (лотерея)', props.profile.xpThisWeek],
  ['Лучший стрик', props.profile.counters.bestStreak],
  ['Золотое пиво', props.profile.goldenBeers],
]);

const tabs = computed(() => [
  ...(props.history ? [{ label: 'Монеты', icon: 'i-lucide-coins', value: 'coins', badge: props.history.length }] : []),
  { label: 'Ачивки', icon: 'i-lucide-award', value: 'achievements' },
  { label: 'Герои', icon: 'i-lucide-swords', value: 'heroes', badge: props.profile.heroes.length },
  { label: 'Стрики', icon: 'i-lucide-flame', value: 'streaks', badge: props.profile.streaks.length },
  ...(slots.settings ? [{ label: 'Настройки', icon: 'i-lucide-settings', value: 'settings' }] : []),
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
          <ViewerAvatar :src="profile.avatar" :name="profile.viewer.username" />
          <div class="min-w-0">
            <h1 class="truncate text-3xl font-semibold text-highlighted">{{ profile.viewer.username }}</h1>
            <AdminViewerBadges class="mt-1" :viewer="profile.viewer" />
          </div>
        </div>
        <div class="min-w-0 flex-1 lg:ml-auto lg:w-96 lg:flex-none">
          <div class="text-lg font-semibold whitespace-nowrap text-highlighted">
            Уровень {{ profile.viewer.lvl }} · {{ level.rank }}
          </div>
          <UProgress class="my-2" :model-value="level.done" :max="level.size" />
          <div class="text-sm text-muted tabular-nums">
            {{ formatNumber(level.done) }} / {{ formatNumber(level.size) }} XP до следующего
          </div>
        </div>
      </div>
      <p class="mt-4 border-t border-default pt-3 text-sm text-muted">В базе с {{ formatDate(profile.createdAt) }}</p>
    </UCard>

    <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <AdminStatTile label="Монеты сейчас" :value="profile.viewer.coins" />
      <AdminStatTile
        label="Рулетка: итог"
        :value="signed(rouletteNet)"
        :tone="rouletteNet > 0 ? 'success' : rouletteNet < 0 ? 'error' : undefined"
        :hint="`${formatNumber(profile.spinsCount)} спинов`"
      />
      <AdminStatTile label="Выиграно в рулетке" :value="profile.totalWin" />
      <AdminStatTile label="Проиграно в рулетке" :value="profile.totalLoss" />
    </dl>

    <dl class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
      <div v-for="[label, value] in secondary" :key="label" class="flex gap-1.5">
        <dt>{{ label }}:</dt>
        <dd class="font-semibold text-highlighted tabular-nums">{{ formatNumber(value) }}</dd>
      </div>
    </dl>

    <UTabs v-model="tab" :items="tabs" :content="false" variant="link" :ui="{ root: 'items-start', list: 'w-fit', trigger: 'grow-0 px-4' }" />

    <ViewerCoins v-if="tab === 'coins' && history" :history="history" :coins="profile.viewer.coins" />
    <AdminViewerAchievements v-else-if="tab === 'achievements'" :counters="profile.counters" />
    <AdminViewerHeroes v-else-if="tab === 'heroes'" :heroes="profile.heroes" />
    <slot v-else-if="tab === 'settings'" name="settings" />
    <UCard v-else>
      <template #header>
        <h2 class="text-lg font-semibold text-highlighted">Стрики просмотров</h2>
      </template>
      <ul v-if="profile.streaks.length" class="max-h-96 divide-y divide-default overflow-y-auto">
        <li v-for="streak in profile.streaks" :key="streak.value" class="flex justify-between gap-3 py-2">
          <span class="font-semibold tabular-nums">Стримов подряд: {{ streak.value }}</span>
          <span class="text-sm text-muted">{{ formatDate(streak.createdAt) }}</span>
        </li>
      </ul>
      <p v-else class="text-sm text-muted">Наград за стрик ещё не было.</p>
    </UCard>
  </div>
</template>
