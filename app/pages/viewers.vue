<script setup lang="ts">
// Зрители канала: поиск по нику, сортировка, страницы. Ник открывает профиль. Скрытые зрители в списке не показаны.
import type { PublicViewer, PublicViewers } from '#shared/viewerSite';
import { getRankConfigByLevel } from '~/utils/chat/ranks';

definePageMeta({ layout: 'site' });
useHead({ title: 'Зрители' });

const PAGE_SIZE = 25;

const data = ref<PublicViewers | null>(null);
const problem = ref('');

const load = async () => {
  try {
    data.value = await $fetch<PublicViewers>('/api/public/viewers');
    problem.value = '';
  } catch {
    problem.value = 'Не удалось загрузить зрителей. Попробуйте чуть позже.';
  }
};
onMounted(load);

const SORTS = {
  coins: { label: 'По монетам', compare: (a: PublicViewer, b: PublicViewer) => b.coins - a.coins },
  xp: { label: 'По уровню и XP', compare: (a: PublicViewer, b: PublicViewer) => b.lvl - a.lvl || b.xp - a.xp },
  name: { label: 'По нику', compare: (a: PublicViewer, b: PublicViewer) => a.username.localeCompare(b.username) },
};
type Sort = keyof typeof SORTS;
const sortItems = (Object.keys(SORTS) as Sort[]).map((value) => ({ value, label: SORTS[value].label }));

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
  ['Зрителей', viewers.value.length],
  ['Монет у всех', viewers.value.reduce((sum, viewer) => sum + viewer.coins, 0)],
  ['XP у всех', viewers.value.reduce((sum, viewer) => sum + viewer.xp, 0)],
] as const);

const columns = [
  { accessorKey: 'username', header: 'Ник' },
  { accessorKey: 'coins', header: 'Монеты' },
  { accessorKey: 'lvl', header: 'Уровень' },
  { accessorKey: 'xp', header: 'XP' },
];
const profileLink = (viewer: PublicViewer): string => `/u/${encodeURIComponent(viewer.username)}`;
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col gap-1">
      <h1 class="text-xl font-semibold text-highlighted">Зрители</h1>
      <p class="text-sm text-muted">Все, кто писал в чат: монеты, уровни и метки. Ник открывает профиль.</p>
    </div>

    <UAlert v-if="problem" color="error" variant="subtle" icon="i-lucide-unplug" :description="problem" />

    <template v-if="data">
      <dl class="grid grid-cols-3 gap-2 sm:gap-3">
        <AdminStatTile v-for="[label, value] in totals" :key="label" :label="label" :value="value" />
      </dl>

      <div class="flex flex-wrap items-center gap-2">
        <UInput
          v-model="query"
          type="search"
          icon="i-lucide-search"
          size="lg"
          placeholder="Найти по нику"
          aria-label="Поиск зрителя по нику"
          class="w-full max-w-md"
        />
        <USelect v-model="sort" :items="sortItems" size="lg" class="w-56" aria-label="Сортировка" />
      </div>

      <UTable
        :data="rows"
        :columns="columns"
        :empty="viewers.length ? 'Никого не нашлось' : 'Пока никого нет'"
        class="hidden shrink-0 rounded-md border border-default sm:block"
      >
        <template #username-cell="{ row }">
          <div class="flex flex-wrap items-center gap-2">
            <UButton :to="profileLink(row.original)" color="neutral" variant="link" class="p-0 font-semibold text-highlighted hover:underline">
              {{ row.original.username }}
            </UButton>
            <AdminViewerBadges :viewer="row.original" />
          </div>
        </template>
        <template #lvl-cell="{ row }">
          <span class="font-semibold text-highlighted tabular-nums">{{ row.original.lvl }}</span>
          <span class="ml-2 text-xs text-muted">{{ getRankConfigByLevel(row.original.lvl).rankTitle }}</span>
        </template>
        <template #xp-cell="{ row }"><span class="tabular-nums">{{ formatNumber(row.original.xp) }}</span></template>
        <template #coins-cell="{ row }">
          <span class="font-semibold text-highlighted tabular-nums">{{ formatNumber(row.original.coins) }}</span>
        </template>
      </UTable>

      <!-- На телефоне таблица не помещается: вместо неё карточки -->
      <ul class="flex flex-col gap-2 sm:hidden">
        <li v-if="!rows.length" class="py-6 text-center text-sm text-muted">
          {{ viewers.length ? 'Никого не нашлось' : 'Пока никого нет' }}
        </li>
        <li v-for="viewer in rows" :key="viewer.username">
          <NuxtLink
            :to="profileLink(viewer)"
            class="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-default bg-elevated/30 px-4 py-3"
          >
            <span class="flex min-w-0 flex-col gap-1">
              <span class="truncate font-semibold text-highlighted">{{ viewer.username }}</span>
              <AdminViewerBadges :viewer="viewer" />
              <span class="text-xs text-muted">Уровень {{ viewer.lvl }} · {{ getRankConfigByLevel(viewer.lvl).rankTitle }}</span>
            </span>
            <span class="shrink-0 text-right">
              <span class="block text-lg font-semibold text-highlighted tabular-nums">{{ formatNumber(viewer.coins) }}</span>
              <span class="block text-xs text-muted">монет</span>
            </span>
          </NuxtLink>
        </li>
      </ul>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm text-muted">Найдено: {{ found.length }}</span>
        <UPagination v-if="found.length > PAGE_SIZE" v-model:page="page" :total="found.length" :items-per-page="PAGE_SIZE" />
      </div>
      <p v-if="data.hiddenCount" class="text-xs text-muted">
        Ещё {{ data.hiddenCount }} зрителей скрыли профиль и в списке не показаны.
      </p>
    </template>
    <USkeleton v-else-if="!problem" class="h-64 w-full" />
  </div>
</template>
