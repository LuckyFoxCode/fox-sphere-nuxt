<script setup lang="ts">
// Главная: кто мы, идёт ли эфир, топ зрителей, экономика в цифрах и как всё устроено. Разделы сайта в шапке, здесь их не повторяем.
import type { PublicEconomy, PublicViewers } from '#shared/viewerSite';

definePageMeta({ layout: 'site' });
const { t, fill, plural, num } = useSiteI18n();
useHead({ title: () => t.value.nav.home });

const { stream } = usePublicStream();
const { user } = useSiteUser();
const christmas = useSiteChristmas();
const dates = useSiteDates();
const hasSide = computed(() => Boolean(christmas.value) || dates.value.length > 0);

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
    <section class="flex flex-col items-start gap-6 py-4 sm:py-8">
      <h1 class="m-0">
        <SiteLogo large plain label="LuckyFoxCode" />
      </h1>
      <p class="max-w-2xl text-base text-muted sm:text-lg">{{ t.home.tagline }}</p>

      <div class="flex flex-wrap items-center gap-2">
        <UButton to="/commands" icon="i-lucide-terminal" size="lg">{{ t.nav.commands }}</UButton>
        <UButton to="/games" icon="i-lucide-gamepad-2" color="neutral" variant="subtle" size="lg">{{ t.nav.games }}</UButton>
      </div>

      <!-- Статус эфира слева, праздничные плашки (Новый год, Валентин, личные даты) справа -->
      <div class="grid w-full gap-4 *:h-full" :class="hasSide && 'lg:grid-cols-2'">
        <UCard aria-live="polite">
          <div v-if="!stream" class="flex flex-col gap-2">
            <USkeleton class="h-5 w-40" />
            <USkeleton class="h-4 w-64" />
          </div>
          <div v-else-if="stream.live" class="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <span class="flex items-center gap-2 font-semibold text-highlighted">
                <span class="size-2.5 rounded-full bg-error" aria-hidden="true" />
                {{ t.home.live }}
              </span>
              <span class="truncate text-sm text-default">{{ stream.title || t.home.noTitle }}</span>
              <span class="text-sm text-muted">
                {{ stream.game || t.home.noGame }} · {{ fill(t.home.watching, { n: num(stream.viewers) }) }}
              </span>
            </div>
            <UButton to="https://www.twitch.tv/luckyfoxcode" target="_blank" rel="noopener" icon="i-lucide-twitch">{{ t.home.watch }}</UButton>
          </div>
          <div v-else class="flex flex-col gap-1">
            <span class="flex items-center gap-2 font-semibold text-highlighted">
              <span class="size-2.5 rounded-full bg-accented" aria-hidden="true" />
              {{ stream?.live === false ? t.home.offline : t.home.unknown }}
            </span>
            <span class="text-sm text-muted">
              {{ stream?.live === false ? t.home.offlineText : t.home.unknownText }}
            </span>
          </div>
        </UCard>
        <div v-if="hasSide" class="flex flex-col gap-4 *:flex-1">
          <SiteNewYearBanner v-if="christmas" />
          <SiteDateBanner />
        </div>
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
