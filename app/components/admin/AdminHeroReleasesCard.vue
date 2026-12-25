<script setup lang="ts">
// Управление открытием покупных героев из админки: тумблер сразу включает или скрывает героя
// на сайте, в !shop, !buy hero и !use hero без коммита и деплоя.
import {
  DEFAULT_HERO_ID,
  HEROES,
  isHeroReleased,
  resolveHeroSkinKey,
  type HeroDefinition,
  type HeroReleaseOverrides,
  type HeroRole,
} from '#shared/heroes';
import { buildPortraitStyle } from '~/utils/heroPortrait';

const { leaveIfSignedOut } = useAdminApi();

const evolvingHeroes = HEROES.filter((hero) => hero.access === 'all' && Boolean(hero.evolutions?.length));
const basicPaidHeroes = HEROES.filter(
  (hero) => hero.access === 'all' && !hero.evolutions?.length && hero.id !== DEFAULT_HERO_ID,
);
const managedHeroes = [...basicPaidHeroes, ...evolvingHeroes];

const releases = ref<HeroReleaseOverrides>({});
const loading = ref(true);
const saving = reactive<Record<string, boolean>>({});
const problem = ref('');
const open = ref(true);

const ROLE_LABEL: Record<HeroRole, string> = {
  tank: 'Танк',
  assassin: 'Убийца',
  fighter: 'Боец',
  mage: 'Маг',
  ranger: 'Стрелок',
};

const releasedCount = computed(
  () => managedHeroes.filter((hero) => isHeroReleased(hero, releases.value)).length,
);

const skinKeysOf = (hero: HeroDefinition): { level: number; key: string }[] => [
  { level: 1, key: hero.id },
  ...(hero.evolutions ?? []).map((evo) => ({
    level: evo.minLevel,
    key: resolveHeroSkinKey(hero.id, evo.minLevel, evo.minLevel),
  })),
];

const load = async () => {
  loading.value = true;
  problem.value = '';
  try {
    releases.value = await $fetch<HeroReleaseOverrides>('/api/heroes-releases');
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  } finally {
    loading.value = false;
  }
};

const toggleHero = async (hero: HeroDefinition, next: boolean) => {
  saving[hero.id] = true;
  problem.value = '';
  try {
    const response = await $fetch<{ ok: boolean; releases: HeroReleaseOverrides }>('/api/admin/heroes', {
      method: 'POST',
      body: { id: hero.id, released: next },
    });
    releases.value = response.releases;
  } catch (error) {
    if (!(await leaveIfSignedOut(error))) problem.value = adminErrorText(error);
  } finally {
    saving[hero.id] = false;
  }
};

onMounted(load);
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-sparkles" class="size-5 text-primary" />
          <h2 class="text-base font-semibold text-highlighted">Магазин героев</h2>
          <UBadge color="neutral" variant="subtle">
            открыто {{ releasedCount }} из {{ managedHeroes.length }}
          </UBadge>
        </div>
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          :icon="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          @click="open = !open"
        >
          {{ open ? 'Свернуть' : 'Развернуть' }}
        </UButton>
      </div>
    </template>

    <div v-show="open" class="flex flex-col gap-5">
      <p class="text-sm text-muted">
        Включённый герой сразу появляется на странице «Герои», в магазине <code>!shop</code> и в покупке. Если выключить
        обратно — у уже купивших зрителей герой остаётся, а для новых скрывается в «Скоро в магазине».
      </p>

      <UAlert
        v-if="problem"
        color="error"
        variant="subtle"
        icon="i-lucide-alert-circle"
        title="Не удалось обновить список героев"
        :description="problem"
      >
        <template #actions>
          <UButton color="neutral" variant="outline" size="sm" @click="load">Повторить</UButton>
        </template>
      </UAlert>

      <div v-if="loading" class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <USkeleton v-for="n in 6" :key="n" class="h-28 rounded-lg" />
      </div>

      <template v-else>
        <div class="flex flex-col gap-2">
          <h3 class="text-sm font-semibold text-highlighted">Базовые покупные ({{ basicPaidHeroes.length }})</h3>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3 *:h-full">
            <div
              v-for="hero in basicPaidHeroes"
              :key="hero.id"
              class="flex items-center justify-between gap-3 rounded-lg border p-3"
              :class="isHeroReleased(hero, releases) ? 'border-primary/40 bg-primary/5' : 'border-default bg-elevated/20'"
            >
              <div class="flex min-w-0 items-center gap-3">
                <div class="size-12 shrink-0 overflow-hidden rounded-md bg-elevated/60">
                  <div
                    class="size-full"
                    :class="hero.portrait ? 'scale-165' : 'scale-125'"
                    :style="buildPortraitStyle(hero)"
                    role="img"
                    :aria-label="hero.name"
                  />
                </div>
                <div class="min-w-0">
                  <div class="truncate text-sm font-semibold text-highlighted">{{ hero.name }}</div>
                  <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <span>{{ ROLE_LABEL[hero.role] }}</span>
                    <span>·</span>
                    <span class="tabular-nums">{{ hero.price }} монет</span>
                  </div>
                </div>
              </div>
              <USwitch
                :model-value="isHeroReleased(hero, releases)"
                :disabled="Boolean(saving[hero.id])"
                :aria-label="`Открыть героя ${hero.name}`"
                @update:model-value="(value: boolean) => toggleHero(hero, value)"
              />
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-2">
          <h3 class="text-sm font-semibold text-highlighted">С эволюцией 1 / 15 / 50 ур. ({{ evolvingHeroes.length }})</h3>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3 *:h-full">
            <div
              v-for="hero in evolvingHeroes"
              :key="hero.id"
              class="flex flex-col justify-between gap-3 rounded-lg border p-3"
              :class="isHeroReleased(hero, releases) ? 'border-primary/40 bg-primary/5' : 'border-default bg-elevated/20'"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="truncate text-sm font-semibold text-highlighted">{{ hero.name }}</div>
                  <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <span>{{ ROLE_LABEL[hero.role] }}</span>
                    <span>·</span>
                    <span class="tabular-nums">{{ hero.price }} монет</span>
                  </div>
                </div>
                <USwitch
                  :model-value="isHeroReleased(hero, releases)"
                  :disabled="Boolean(saving[hero.id])"
                  :aria-label="`Открыть героя ${hero.name}`"
                  @update:model-value="(value: boolean) => toggleHero(hero, value)"
                />
              </div>

              <div class="flex items-center gap-2">
                <div
                  v-for="stage in skinKeysOf(hero)"
                  :key="stage.level"
                  class="flex flex-col items-center gap-0.5"
                >
                  <div class="size-12 overflow-hidden rounded-md bg-elevated/60">
                    <div
                      class="size-full scale-125"
                      :style="buildPortraitStyle(hero, stage.key)"
                      role="img"
                      :aria-label="`${hero.name} Lv ${stage.level}`"
                    />
                  </div>
                  <span class="text-xs text-muted tabular-nums">Lv {{ stage.level }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </UCard>
</template>
