<script setup lang="ts">
// Зрители канала: поиск по нику, сортировка, страницы. Ник открывает профиль. Скрытые зрители в списке не показаны.
import type { PublicViewer, PublicViewers } from '#shared/viewerSite';
import { getRankConfigByLevel } from '~/utils/chat/rankTitles';

definePageMeta({ layout: 'site' });
const { t, fill, plural, num } = useSiteI18n();
useHead({ title: () => t.value.viewers.title });

const PAGE_SIZE = 25;

const data = ref<PublicViewers | null>(null);
const problem = ref('');

const load = async () => {
  try {
    data.value = await $fetch<PublicViewers>('/api/public/viewers');
    problem.value = '';
  } catch {
    problem.value = 'loadError';
  }
};
onMounted(load);

const SORTS = {
  coins: { compare: (a: PublicViewer, b: PublicViewer) => b.coins - a.coins },
  xp: { compare: (a: PublicViewer, b: PublicViewer) => b.lvl - a.lvl || b.xp - a.xp },
  name: { compare: (a: PublicViewer, b: PublicViewer) => a.username.localeCompare(b.username) },
};
type Sort = keyof typeof SORTS;
const SORT_LABELS = { coins: 'sortCoins', xp: 'sortXp', name: 'sortName' } as const;
const sortItems = computed(() =>
  (Object.keys(SORTS) as Sort[]).map((value) => ({ value, label: t.value.viewers[SORT_LABELS[value]] })),
);

const query = ref('');
const sort = ref<Sort>('coins');
const page = ref(1);
watch([query, sort], () => (page.value = 1));

const viewers = computed(() => data.value?.viewers ?? []);
const found = computed(() => {
  const needle = query.value.trim().replace(/^@/, '').toLowerCase();
  return viewers.value
    .filter((viewer) => viewer.username.toLowerCase().includes(needle))
    .sort((a, b) => SORTS[sort.value].compare(a, b) || a.username.localeCompare(b.username));
});
const rows = computed(() => found.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));

const totals = computed(() => [
  [t.value.viewers.totalViewers, viewers.value.length],
  [t.value.viewers.totalCoins, viewers.value.reduce((sum, viewer) => sum + viewer.coins, 0)],
  [t.value.viewers.totalXp, viewers.value.reduce((sum, viewer) => sum + viewer.xp, 0)],
] as const);

const columns = computed(() => [
  { accessorKey: 'username', header: t.value.viewers.colName },
  { accessorKey: 'coins', header: t.value.viewers.colCoins },
  { accessorKey: 'lvl', header: t.value.viewers.colLevel },
  { accessorKey: 'xp', header: t.value.viewers.colXp },
]);
const profileLink = (viewer: PublicViewer): string => `/u/${encodeURIComponent(viewer.username)}`;
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col gap-1">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.viewers.title }}</h1>
      <p class="text-sm text-muted">{{ t.viewers.subtitle }}</p>
    </div>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      :description="t.common.loadError"
      :actions="[{ label: t.common.retry, icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: load }]"
    />

    <template v-if="data">
      <dl class="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
        <AdminStatTile v-for="[label, value] in totals" :key="label" :label="label" :value="num(value)" />
      </dl>

      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <UInput
          v-model="query"
          type="search"
          icon="i-lucide-search"
          size="lg"
          :placeholder="t.viewers.searchPlaceholder"
          :aria-label="t.viewers.searchAria"
          class="w-full sm:flex-1"
        />
        <USelect v-model="sort" :items="sortItems" size="lg" class="w-full sm:w-56" :aria-label="t.viewers.sortAria" />
      </div>

      <UTable
        :data="rows"
        :columns="columns"
        :empty="viewers.length ? t.viewers.notFound : t.viewers.nobodyYet"
        class="hidden shrink-0 rounded-md border border-default sm:block"
      >
        <template #username-cell="{ row }">
          <div class="flex flex-wrap items-center gap-2">
            <UButton :to="profileLink(row.original)" color="neutral" variant="link" class="p-0 font-semibold text-highlighted transition-colors hover:text-primary hover:underline">
              {{ row.original.username }}
            </UButton>
            <AdminViewerBadges :viewer="row.original" />
          </div>
        </template>
        <template #lvl-cell="{ row }">
          <span class="font-semibold text-highlighted tabular-nums">{{ row.original.lvl }}</span>
          <span class="ml-2 text-xs text-muted">{{ getRankConfigByLevel(row.original.lvl).rankTitle }}</span>
        </template>
        <template #xp-cell="{ row }"><span class="tabular-nums">{{ num(row.original.xp) }}</span></template>
        <template #coins-cell="{ row }">
          <span class="font-semibold text-highlighted tabular-nums">{{ num(row.original.coins) }}</span>
        </template>
      </UTable>

      <!-- На телефоне таблица не помещается: вместо неё карточки -->
      <ul class="flex flex-col gap-2 sm:hidden">
        <li v-if="!rows.length" class="py-6 text-center text-sm text-muted">
          {{ viewers.length ? t.viewers.notFound : t.viewers.nobodyYet }}
        </li>
        <li v-for="viewer in rows" :key="viewer.username">
          <NuxtLink
            :to="profileLink(viewer)"
            class="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-default bg-elevated/30 px-4 py-3 transition-colors hover:border-primary/50"
          >
            <span class="flex min-w-0 flex-col gap-1">
              <span class="truncate font-semibold text-highlighted">{{ viewer.username }}</span>
              <AdminViewerBadges :viewer="viewer" />
              <span class="text-xs text-muted">{{ t.viewers.colLevel }} {{ viewer.lvl }} · {{ getRankConfigByLevel(viewer.lvl).rankTitle }}</span>
            </span>
            <span class="shrink-0 text-right">
              <span class="block text-lg font-semibold text-highlighted tabular-nums">{{ num(viewer.coins) }}</span>
              <span class="block text-xs text-muted">{{ t.viewers.coinsUnit }}</span>
            </span>
          </NuxtLink>
        </li>
      </ul>

      <div v-if="viewers.length" class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm text-muted">{{ fill(t.viewers.found, { n: found.length }) }}</span>
        <UPagination v-if="found.length > PAGE_SIZE" v-model:page="page" :total="found.length" :items-per-page="PAGE_SIZE" />
      </div>
      <p v-if="data.hiddenCount" class="text-xs text-muted">
        {{ fill(plural(data.hiddenCount, t.viewers.hidden), { n: data.hiddenCount }) }}
      </p>
    </template>
    <USkeleton v-else-if="!problem" class="h-64 w-full" />
  </div>
</template>
