<script setup lang="ts">
// События: базовый слой «Живой мир» (4 времени года + день/ночь) и праздничные темы поверх него.
import { SEASONS, type SeasonStates } from '#shared/seasons';
import type { WorldSettings } from '#shared/world';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const { leaveIfSignedOut } = useAdminApi();
const world = ref<WorldSettings | null>(null);
const states = ref<SeasonStates | null>(null);
const loading = ref(true);
const problem = ref('');

const load = async () => {
  try {
    const [nextWorld, nextSeasons] = await Promise.all([
      $fetch<WorldSettings>('/api/world'),
      $fetch<SeasonStates>('/api/seasons'),
    ]);
    world.value = nextWorld;
    states.value = nextSeasons;
    problem.value = '';
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  } finally {
    loading.value = false;
  }
};

let timer: ReturnType<typeof setTimeout> | undefined;
let alive = true;
const refresh = async () => {
  await load();
  if (alive) timer = setTimeout(refresh, 5000);
};
onMounted(refresh);
onBeforeUnmount(() => {
  alive = false;
  clearTimeout(timer);
});
</script>

<template>
  <AdminPage
    title="События"
    description="Базовый живой мир оверлея и праздничные темы поверх него."
    feature="events"
  >
    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      title="Не удалось загрузить события"
      :description="problem"
    >
      <template #actions>
        <UButton size="xs" color="neutral" variant="outline" @click="load">
          Повторить
        </UButton>
      </template>
    </UAlert>

    <template v-if="loading && !world && !states">
      <USkeleton class="h-72 w-full rounded-xl" />
      <div class="grid gap-4 xl:grid-cols-2">
        <USkeleton v-for="i in 4" :key="i" class="h-64 w-full rounded-xl" />
      </div>
    </template>

    <template v-else>
      <AdminWorldCard :settings="world" @changed="load" />

      <div class="flex flex-col gap-3">
        <h2 class="text-base font-semibold text-highlighted">Праздники поверх мира</h2>
        <div class="grid items-stretch gap-4 xl:grid-cols-2 *:h-full">
          <AdminSeasonCard
            v-for="season in SEASONS"
            :key="season.id"
            :season="season"
            :state="states?.[season.id] ?? null"
            @changed="load"
          />
        </div>
      </div>
    </template>
  </AdminPage>
</template>
