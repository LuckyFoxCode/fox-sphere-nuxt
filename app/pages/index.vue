<script setup lang="ts">
// Главная: кто мы, идёт ли эфир, топ зрителей, экономика в цифрах и как всё устроено. Разделы сайта в шапке, здесь их не повторяем.
import type { PublicEconomy, PublicViewers } from '#shared/viewerSite';

definePageMeta({ layout: 'site' });
useHead({ title: 'Главная' });

const { stream } = usePublicStream();
const { user } = useSiteUser();
const christmas = useSiteChristmas();

const viewers = ref<PublicViewers | null>(null);
const economy = ref<PublicEconomy | null>(null);
onMounted(async () => {
  const [v, e] = await Promise.allSettled([
    $fetch<PublicViewers>('/api/public/viewers'),
    $fetch<PublicEconomy>('/api/public/economy', { query: { period: '30' } }),
  ]);
  if (v.status === 'fulfilled') viewers.value = v.value;
  if (e.status === 'fulfilled') economy.value = e.value;
});

const top = computed(() => [...(viewers.value?.viewers ?? [])].sort((a, b) => b.coins - a.coins).slice(0, 5));

const steps = [
  { icon: 'i-lucide-message-circle', title: 'Пишите в чат', text: 'За сообщения и просмотры идут XP, растёт уровень.' },
  { icon: 'i-lucide-coins', title: 'Копите монеты', text: 'Монеты дают активность, награды и игры на стриме.' },
  { icon: 'i-lucide-swords', title: 'Тратьте и играйте', text: 'Рулетка, рыбалка, башня, дуэли и герои с магазином.' },
];
</script>

<template>
  <div class="flex flex-col gap-10">
    <section class="flex flex-col items-start gap-6 py-4 sm:py-10">
      <SiteLogo large plain />
      <p class="max-w-2xl text-base text-muted sm:text-lg">
        Сайт Twitch-канала luckyfoxcode: команды бота, игры, герои и экономика чата. Смотреть можно без входа.
      </p>

      <!-- В праздничной теме статус эфира и плашка Нового года стоят рядом, а не друг над другом -->
      <div class="grid w-full gap-4" :class="christmas ? 'max-w-4xl md:grid-cols-2' : 'max-w-2xl'">
        <UCard class="h-full" aria-live="polite">
          <div v-if="!stream" class="flex flex-col gap-2">
            <USkeleton class="h-5 w-40" />
            <USkeleton class="h-4 w-64" />
          </div>
          <div v-else-if="stream.live" class="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <span class="flex items-center gap-2 font-semibold text-highlighted">
                <span class="size-2.5 rounded-full bg-error" aria-hidden="true" />
                Сейчас в эфире
              </span>
              <span class="truncate text-sm text-default">{{ stream.title || 'Без названия' }}</span>
              <span class="text-sm text-muted">
                {{ stream.game || 'Игра не указана' }} · {{ formatNumber(stream.viewers) }} смотрят
              </span>
            </div>
            <UButton to="https://www.twitch.tv/luckyfoxcode" target="_blank" rel="noopener" icon="i-lucide-twitch">Смотреть</UButton>
          </div>
          <div v-else class="flex flex-col gap-1">
            <span class="flex items-center gap-2 font-semibold text-highlighted">
              <span class="size-2.5 rounded-full bg-accented" aria-hidden="true" />
              {{ stream?.live === false ? 'Сейчас офлайн' : 'Статус эфира неизвестен' }}
            </span>
            <span class="text-sm text-muted">
              {{ stream?.live === false ? 'Эфира нет. Загляните позже или напишите в чат на Twitch.' : 'Откройте Twitch, чтобы проверить самим.' }}
            </span>
          </div>
        </UCard>
        <SiteNewYearBanner v-if="christmas" class="h-full" />
      </div>
    </section>

    <div class="grid items-start gap-4 lg:grid-cols-2 *:h-full">
      <UCard>
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold text-highlighted">Топ-5 по монетам</h2>
            <UButton to="/viewers" color="neutral" variant="link" size="sm">Все зрители</UButton>
          </div>
        </template>
        <ol v-if="top.length" class="flex flex-col divide-y divide-default">
          <li v-for="(viewer, index) in top" :key="viewer.username" class="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
            <span class="w-5 text-sm text-muted tabular-nums">{{ index + 1 }}</span>
            <NuxtLink :to="`/u/${encodeURIComponent(viewer.username)}`" class="min-w-0 flex-1 truncate font-semibold text-highlighted hover:underline">
              {{ viewer.username }}
            </NuxtLink>
            <span class="font-semibold tabular-nums">{{ formatNumber(viewer.coins) }}</span>
          </li>
        </ol>
        <p v-else-if="viewers" class="text-sm text-muted">Пока никого нет.</p>
        <USkeleton v-else class="h-32 w-full" />
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold text-highlighted">Экономика в цифрах</h2>
            <UButton to="/economy" color="neutral" variant="link" size="sm">Подробнее</UButton>
          </div>
        </template>
        <dl v-if="economy" class="grid grid-cols-2 gap-3">
          <AdminStatTile label="В обороте" :value="economy.circulation" :hint="`у ${formatNumber(economy.holders)} зрителей`" />
          <AdminStatTile label="Пришло за 30 дней" :value="economy.summary.earned" tone="success" />
        </dl>
        <USkeleton v-else class="h-32 w-full" />
      </UCard>
    </div>

    <section aria-labelledby="how-title" class="flex flex-col gap-4">
      <h2 id="how-title" class="text-xl font-semibold text-highlighted">Как это работает</h2>
      <div class="grid gap-4 sm:grid-cols-3 *:h-full">
        <UCard v-for="(step, index) in steps" :key="step.title">
          <div class="flex items-start gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
              <UIcon :name="step.icon" class="size-5" />
            </span>
            <div class="flex flex-col gap-1">
              <h3 class="font-semibold text-highlighted">{{ index + 1 }}. {{ step.title }}</h3>
              <p class="text-sm text-muted">{{ step.text }}</p>
            </div>
          </div>
        </UCard>
      </div>
      <p class="text-sm text-muted">
        Свой профиль виден всем по умолчанию, но его можно скрыть в настройках.
        <NuxtLink v-if="!user" to="/auth/twitch/viewer/login" external class="text-primary underline underline-offset-2">Войти через Twitch</NuxtLink>
        <NuxtLink v-else to="/me" class="text-primary underline underline-offset-2">Открыть мой профиль</NuxtLink>
      </p>
    </section>
  </div>
</template>
