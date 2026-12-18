<script setup lang="ts">
// Главная: статус эфира, витрина героев, топ зрителей, экономика в цифрах и как всё устроено.
import { HEROES } from '#shared/heroes';
import type { PublicEconomy, PublicViewers } from '#shared/viewerSite';
import { buildPortraitStyle } from '~/utils/heroPortrait';

definePageMeta({ layout: 'site' });
const { t, fill, plural, num } = useSiteI18n();
useHead({ title: () => t.value.nav.home });

const { stream } = usePublicStream();
const { user } = useSiteUser();
const christmas = useSiteChristmas();
const dates = useSiteDates();
const showcaseHeroes = HEROES.slice(0, 3);
const hasSide = computed(() => Boolean(christmas.value) || dates.value.length > 0);
const sideCount = computed(() => (christmas.value ? 1 : 0) + dates.value.length);

const viewers = ref<PublicViewers | null>(null);
const viewersError = ref(false);
const economy = ref<PublicEconomy | null>(null);
const economyError = ref(false);

const loadViewers = async () => {
  viewersError.value = false;
  try {
    viewers.value = await $fetch<PublicViewers>('/api/public/viewers');
  } catch {
    viewersError.value = true;
  }
};
const loadEconomy = async () => {
  economyError.value = false;
  try {
    economy.value = await $fetch<PublicEconomy>('/api/public/economy', { query: { period: '30' } });
  } catch {
    economyError.value = true;
  }
};
onMounted(() => {
  void Promise.allSettled([loadViewers(), loadEconomy()]);
});

const top = computed(() => [...(viewers.value?.viewers ?? [])].sort((a, b) => b.coins - a.coins).slice(0, 5));

const STEP_ICONS = ['i-lucide-message-circle', 'i-lucide-coins', 'i-lucide-swords'];
const stepIcon = (index: number): string => STEP_ICONS[index] ?? 'i-lucide-star';
</script>

<template>
  <div class="flex flex-col gap-10">
    <section class="grid items-center gap-8 py-4 sm:py-8 lg:grid-cols-12">
      <div class="flex flex-col items-start gap-5 lg:col-span-7">
        <div aria-live="polite" class="flex flex-col items-start gap-1.5">
          <USkeleton v-if="!stream" class="h-8 w-52 rounded-full" />
          <a
            v-else
            href="https://www.twitch.tv/luckyfoxcode"
            target="_blank"
            rel="noopener"
            class="inline-flex items-center gap-2 rounded-full border border-default bg-elevated/60 px-3 py-1 text-xs font-medium text-highlighted transition-colors hover:border-primary/50 hover:text-primary"
          >
            <span
              class="size-2 shrink-0 rounded-full"
              :class="stream.live ? 'animate-pulse bg-error' : 'bg-accented'"
              aria-hidden="true"
            />
            <template v-if="stream.live">
              <span>{{ t.home.live }}</span>
              <span class="text-muted">·</span>
              <span class="text-muted tabular-nums">{{ fill(t.home.watching, { n: num(stream.viewers) }) }}</span>
            </template>
            <template v-else>
              <span>LuckyFoxCode</span>
              <span class="text-muted">·</span>
              <span class="text-muted">{{ stream.live === false ? t.home.offline : t.home.unknown }}</span>
            </template>
            <UIcon name="i-lucide-arrow-up-right" class="size-3.5 text-muted" />
          </a>
          <p v-if="stream?.live" class="max-w-xl truncate text-xs text-muted">
            {{ stream.title || t.home.noTitle }} · {{ stream.game || t.home.noGame }}
          </p>
        </div>

        <h1 class="text-3xl font-bold tracking-tight text-highlighted sm:text-5xl">
          {{ t.home.heroTitle }}
        </h1>
        <p class="max-w-xl text-base text-muted sm:text-lg">{{ t.home.tagline }}</p>

        <div class="flex flex-wrap items-center gap-2">
          <UButton
            v-if="stream?.live"
            to="https://www.twitch.tv/luckyfoxcode"
            target="_blank"
            rel="noopener"
            icon="i-lucide-twitch"
            size="lg"
          >
            {{ t.home.watch }}
          </UButton>
          <UButton
            to="/commands"
            icon="i-lucide-terminal"
            size="lg"
            :color="stream?.live ? 'neutral' : 'primary'"
            :variant="stream?.live ? 'subtle' : 'solid'"
          >
            {{ t.nav.commands }}
          </UButton>
          <UButton to="/games" icon="i-lucide-gamepad-2" color="neutral" variant="subtle" size="lg">
            {{ t.nav.games }}
          </UButton>
        </div>
      </div>

      <div class="relative overflow-hidden rounded-2xl border border-default bg-elevated/40 p-4 sm:p-5 lg:col-span-5">
        <div class="pointer-events-none absolute -top-12 -right-12 size-44 rounded-full bg-primary/15 blur-3xl" aria-hidden="true" />
        <div class="relative flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <span class="flex items-center gap-2 text-sm font-semibold text-highlighted">
              <UIcon name="i-lucide-swords" class="size-4 text-primary" />
              {{ t.home.heroesShowcase }}
            </span>
            <UButton to="/heroes" color="neutral" variant="link" size="sm" trailing-icon="i-lucide-arrow-right" class="transition-colors hover:text-primary">
              {{ t.home.allHeroes }}
            </UButton>
          </div>

          <div class="grid grid-cols-3 gap-2.5 sm:gap-3">
            <NuxtLink
              v-for="hero in showcaseHeroes"
              :key="hero.id"
              to="/heroes"
              class="group flex flex-col items-center gap-2 rounded-xl border border-default bg-default/70 p-2.5 text-center transition-colors hover:border-primary/50 sm:p-3"
            >
              <div class="size-16 shrink-0 overflow-hidden rounded-lg bg-elevated/60 sm:size-20">
                <div class="size-full scale-175 transition-transform duration-200 group-hover:scale-190" :style="buildPortraitStyle(hero)" role="img" :aria-label="hero.name" />
              </div>
              <span class="max-w-full truncate text-xs font-semibold text-highlighted transition-colors group-hover:text-primary sm:text-sm">
                {{ hero.name }}
              </span>
              <UBadge :color="hero.price ? 'primary' : 'success'" variant="soft" size="sm" class="tabular-nums">
                {{ hero.price ? num(hero.price) : t.heroes.free }}
              </UBadge>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Праздничные плашки (Новый год, Валентин, личные даты) -->
    <div v-if="hasSide" class="grid w-full gap-4 *:h-full" :class="sideCount > 1 && 'md:grid-cols-2'">
      <SiteNewYearBanner v-if="christmas" />
      <SiteDateBanner />
    </div>

    <div class="grid items-start gap-4 lg:grid-cols-2 *:h-full">
      <UCard>
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold text-highlighted">{{ t.home.topTitle }}</h2>
            <UButton to="/viewers" color="neutral" variant="link" size="sm">{{ t.home.allViewers }}</UButton>
          </div>
        </template>
        <ol v-if="top.length" class="flex flex-col divide-y divide-default">
          <li v-for="(viewer, index) in top" :key="viewer.username" class="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
            <span class="w-5 text-sm text-muted tabular-nums">{{ index + 1 }}</span>
            <NuxtLink :to="`/u/${encodeURIComponent(viewer.username)}`" class="min-w-0 flex-1 truncate font-semibold text-highlighted transition-colors hover:text-primary hover:underline">
              {{ viewer.username }}
            </NuxtLink>
            <span class="font-semibold tabular-nums">{{ num(viewer.coins) }}</span>
          </li>
        </ol>
        <p v-else-if="viewers" class="text-sm text-muted">{{ t.home.nobody }}</p>
        <UAlert
          v-else-if="viewersError"
          color="error"
          variant="subtle"
          icon="i-lucide-unplug"
          :description="t.common.loadError"
          :actions="[{ label: t.common.retry, icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: loadViewers }]"
        />
        <USkeleton v-else class="h-32 w-full" />
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold text-highlighted">{{ t.home.economyTitle }}</h2>
            <UButton to="/economy" color="neutral" variant="link" size="sm">{{ t.home.more }}</UButton>
          </div>
        </template>
        <dl v-if="economy" class="grid grid-cols-2 gap-3">
          <AdminStatTile :label="t.home.circulation" :value="num(economy.circulation)" :hint="fill(plural(economy.holders, t.home.holders), { n: num(economy.holders) })" />
          <AdminStatTile :label="t.home.earned30" :value="num(economy.summary.earned)" tone="success" />
        </dl>
        <UAlert
          v-else-if="economyError"
          color="error"
          variant="subtle"
          icon="i-lucide-unplug"
          :description="t.common.loadError"
          :actions="[{ label: t.common.retry, icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: loadEconomy }]"
        />
        <USkeleton v-else class="h-32 w-full" />
      </UCard>
    </div>

    <section aria-labelledby="how-title" class="flex flex-col gap-4">
      <h2 id="how-title" class="text-xl font-semibold text-highlighted">{{ t.home.howTitle }}</h2>
      <div class="grid gap-4 sm:grid-cols-3 *:h-full">
        <UCard v-for="(step, index) in t.home.steps" :key="step.title">
          <div class="flex items-start gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
              <UIcon :name="stepIcon(index)" class="size-5" />
            </span>
            <div class="flex flex-col gap-1">
              <h3 class="font-semibold text-highlighted">{{ index + 1 }}. {{ step.title }}</h3>
              <p class="text-sm text-muted">{{ step.text }}</p>
            </div>
          </div>
        </UCard>
      </div>
      <p class="text-sm text-muted">
        {{ t.home.profileNote }}
        <NuxtLink v-if="!user" to="/auth/twitch/viewer/login" external class="text-primary underline underline-offset-2">{{ t.home.loginLink }}</NuxtLink>
        <NuxtLink v-else to="/me" class="text-primary underline underline-offset-2">{{ t.home.openProfile }}</NuxtLink>
      </p>
    </section>
  </div>
</template>
