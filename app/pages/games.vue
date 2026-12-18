<script setup lang="ts">
// Игры канала: правила и числа, всё берётся из shared/ (те же данные, что в админке), только чтение.
import { commandsLink } from '~/utils/adminGames';
import { siteGames } from '~/utils/siteGames';
import { siteLinkFor } from '#shared/viewerSite';
import { COMMAND_CATEGORIES } from '#shared/commands';
import { commandText } from '#shared/siteText/commands';

definePageMeta({ layout: 'site' });
const { t, locale } = useSiteI18n();
useHead({ title: () => t.value.games.title });

const { info, problem, load } = usePublicInfo();
onMounted(load);

const prefix = computed(() => info.value?.prefix ?? '');
const games = computed(() =>
  siteGames(prefix.value, locale.value).map((game) =>
    game.id === 'heroes'
      ? { ...game, links: [{ label: t.value.games.allHeroes, to: '/heroes', icon: 'i-lucide-swords' }, ...game.links] }
      : game,
  ),
);
// Ссылка башни на команды: поиск идёт по названию группы на языке сайта
const towerLinks = computed(() => {
  const link = commandsLink('tower');
  const category = COMMAND_CATEGORIES.find((item) => item.id === 'tower')!;
  const title = commandText(locale.value).category('tower', category).title;
  const to = siteLinkFor(link.to.replace(encodeURIComponent(category.title), encodeURIComponent(title)));
  return to ? [{ ...link, label: t.value.games.commands, to }] : [];
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.games.title }}</h1>
      <p class="text-sm text-muted">{{ t.games.subtitle }}</p>
    </div>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      :description="t.common.loadError"
      :actions="[{ label: t.common.retry, icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: load }]"
    />

    <AdminTowerCard :prefix="prefix" :links="towerLinks" :locale="locale" />

    <div class="grid gap-4 lg:grid-cols-2 *:h-full">
      <AdminGameCard
        v-for="game in games"
        :key="game.id"
        :title="game.title"
        :icon="game.icon"
        :summary="game.summary"
        :feature="game.feature"
        :commands="game.commands"
        :prefix="prefix"
        :links="game.links"
        :locale="locale"
      >
        <template #details>
          <ul class="list-disc space-y-1 pl-5 text-sm">
            <li v-for="rule in game.rules" :key="rule">{{ rule }}</li>
          </ul>

          <div v-if="game.table">
            <h3 class="font-semibold text-highlighted">{{ game.table.title }}</h3>
            <table class="mt-2 w-full text-sm">
              <thead>
                <tr class="border-b border-default text-left text-muted">
                  <th class="py-1 pr-4 font-medium">{{ game.table.head[0] }}</th>
                  <th class="py-1 text-right font-medium">{{ game.table.head[1] }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="[name, value] in game.table.rows" :key="name" class="border-b border-default last:border-0">
                  <td class="py-1 pr-4">{{ name }}</td>
                  <td class="py-1 text-right tabular-nums">{{ value }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </AdminGameCard>
    </div>
  </div>
</template>
