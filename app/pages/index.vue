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

type TeaserPart = { text: string; to?: string };
const guideTeaserParts = computed<TeaserPart[]>(() => {
  const g = t.value.home.guideTeaser;
  const tokens: Record<string, { text: string; to: string }> = {
    '{heroes}': { text: g.heroesLink, to: '/heroes' },
    '{tower}': { text: g.towerLink, to: '/games' },
    '{achievements}': { text: g.achievementsLink, to: '/achievements' },
  };
  return g.text
    .split(/(\{heroes\}|\{tower\}|\{achievements\})/g)
    .filter(Boolean)
    .map((chunk) => tokens[chunk] ?? { text: chunk });
});
</script>

<template>
  <div class="flex flex-col gap-10">
    <!-- Hero: на телефоне карточка статуса эфира идёт сразу под кнопками (выше витрины героев),
         на десктопе статус и праздничные плашки выстраиваются в сбалансированный второй ряд одинаковой высоты. -->
    <section class="grid grid-cols-1 gap-6 py-4 sm:py-8 lg:grid-cols-12 lg:gap-8">
      <div class="order-1 flex min-w-0 flex-col items-start gap-5 lg:col-span-7 lg:self-center">
        <h1 class="text-3xl font-bold tracking-tight text-highlighted sm:text-5xl">
          {{ t.home.heroTitle }}
        </h1>
        <p class="max-w-xl text-base text-muted">{{ t.home.tagline }}</p>

        <div class="flex flex-wrap items-center gap-2">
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

      <div class="order-2 min-w-0 lg:order-3 lg:self-stretch" :class="hasSide ? 'lg:col-span-6' : 'lg:col-span-12'">
        <SiteStreamCard />
      </div>

      <div class="order-3 relative min-w-0 overflow-hidden rounded-2xl border border-default bg-elevated/40 p-4 sm:p-5 lg:order-2 lg:col-span-5 lg:self-center">
        <div class="pointer-events-none absolute -top-12 -right-12 size-44 rounded-full bg-primary/15 blur-3xl" aria-hidden="true" />
        <div class="relative flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="flex items-center gap-2 text-sm font-semibold text-highlighted">
              <UIcon name="i-lucide-swords" class="size-4 text-primary" />
              {{ t.home.heroesShowcase }}
            </h2>
            <UButton to="/heroes" color="neutral" variant="link" size="sm" trailing-icon="i-lucide-arrow-right" class="transition-colors hover:text-primary">
              {{ t.home.allHeroes }}
            </UButton>
          </div>

          <div class="grid grid-cols-3 gap-2 sm:gap-3">
            <NuxtLink
              v-for="hero in showcaseHeroes"
              :key="hero.id"
              :to="{ path: '/heroes', hash: `#${hero.id}` }"
              class="group flex min-w-0 flex-col items-center gap-2 rounded-xl border border-default bg-default/70 p-2 text-center transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-3"
            >
              <div class="aspect-square w-full max-w-16 overflow-hidden rounded-lg bg-elevated/60 sm:max-w-20">
                <div
                  class="size-full transition-transform duration-200 motion-reduce:transition-none"
                  :class="
                    hero.portrait
                      ? 'scale-165 group-hover:scale-180 motion-reduce:group-hover:scale-165'
                      : 'scale-125 group-hover:scale-135 motion-reduce:group-hover:scale-125'
                  "
                  :style="buildPortraitStyle(hero)"
                  aria-hidden="true"
                />
              </div>
              <span class="max-w-full truncate text-xs font-semibold text-highlighted transition-colors group-hover:text-primary sm:text-sm">
                {{ hero.name }}
              </span>
              <UBadge
                :color="hero.price ? 'neutral' : 'success'"
                :variant="hero.price ? 'subtle' : 'soft'"
                size="md"
                :icon="hero.price ? 'i-lucide-coins' : undefined"
                :ui="{ base: 'max-w-full text-xs', label: 'truncate', leadingIcon: hero.price ? 'size-3.5 text-warning' : 'size-3.5' }"
                :aria-label="hero.price ? fill(t.heroes.coins, { n: num(hero.price) }) : t.heroes.free"
                :title="hero.price ? fill(t.heroes.coins, { n: num(hero.price) }) : t.heroes.free"
                class="tabular-nums"
              >
                {{ hero.price ? num(hero.price) : t.heroes.free }}
              </UBadge>
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Праздничные плашки (Новый год, Валентин, личные даты): справа от статуса эфира -->
      <div
        v-if="hasSide"
        class="order-4 grid min-w-0 gap-4 lg:col-span-6 lg:self-stretch *:h-full"
        :class="sideCount > 1 && 'sm:grid-cols-2 lg:grid-cols-1'"
      >
        <SiteNewYearBanner v-if="christmas" />
        <SiteDateBanner />
      </div>
    </section>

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

    <!-- Компактный тизер интерактивного гида /guide -->
    <section
      aria-labelledby="guide-teaser-title"
      class="relative overflow-hidden rounded-2xl border border-default bg-elevated/40 p-5 sm:p-6"
    >
      <div class="pointer-events-none absolute -right-12 -bottom-12 size-40 rounded-full bg-primary/12 blur-3xl" aria-hidden="true" />
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex min-w-0 flex-col gap-1.5">
          <p class="flex items-center gap-1.5 font-mono text-xs font-medium text-primary">
            <UIcon name="i-lucide-compass" class="size-3.5 shrink-0" />
            {{ t.home.guideTeaser.eyebrow }}
          </p>
          <h2 id="guide-teaser-title" class="text-lg font-semibold text-highlighted">
            {{ t.home.guideTeaser.title }}
          </h2>
          <p class="max-w-2xl text-sm leading-relaxed text-muted">
            <template v-for="(part, idx) in guideTeaserParts" :key="idx">
              <NuxtLink v-if="part.to" :to="part.to" class="text-default underline decoration-primary/60 underline-offset-2 transition-colors hover:text-primary">
                {{ part.text }}
              </NuxtLink>
              <span v-else>{{ part.text }}</span>
            </template>
          </p>
        </div>
        <UButton
          to="/guide"
          icon="i-lucide-compass"
          trailing-icon="i-lucide-arrow-right"
          color="primary"
          variant="solid"
          size="md"
          class="min-h-11 shrink-0 self-start sm:min-h-0 sm:self-center"
        >
          {{ t.home.guideTeaser.cta }}
        </UButton>
      </div>
    </section>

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
