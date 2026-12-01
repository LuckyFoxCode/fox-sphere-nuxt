<script setup lang="ts">
// Главная сайта. Разделы появляются по мере готовности: пока на месте неготовых стоят карточки «Скоро».
definePageMeta({ layout: 'site' });
const NuxtLink = resolveComponent('NuxtLink');
useHead({ title: 'Главная' });

const sections = [
  { title: 'Команды', text: 'Что умеет бот в чате и как этим пользоваться.', icon: 'i-lucide-terminal', to: '/commands' },
  { title: 'Игры', text: 'Рулетка, рыбалка, башня, дуэли и рейд-босс: правила и числа.', icon: 'i-lucide-gamepad-2', to: '/games' },
  { title: 'Герои и магазин', text: 'Все герои, их характеристики по уровням и цены.', icon: 'i-lucide-swords', to: '/heroes' },
  { title: 'Экономика', text: 'Сколько монет в обороте, куда уходят и откуда берутся.', icon: 'i-lucide-coins', to: '/economy' },
  { title: 'Зрители', text: 'Список зрителей, профили и статистика каждого.', icon: 'i-lucide-users', to: '/viewers' },
  { title: 'Мой профиль', text: 'Ваша статистика и цвета сайта. Нужен вход через Twitch.', icon: 'i-lucide-user', to: '/me' },
];
</script>

<template>
  <div class="flex flex-col gap-12">
    <section class="flex flex-col items-start gap-6 py-6 sm:py-12">
      <SiteLogo large plain />
      <p class="max-w-2xl text-base text-muted sm:text-lg">
        Сайт Twitch-канала luckyfoxcode: команды бота, игры, герои и экономика чата. Смотрите без входа, а войдя через
        Twitch, получите свой профиль.
      </p>
      <div class="flex flex-wrap gap-3">
        <UButton to="https://www.twitch.tv/luckyfoxcode" target="_blank" rel="noopener" size="xl" icon="i-lucide-twitch">
          Смотреть на Twitch
        </UButton>
        <UButton to="/me" size="xl" color="neutral" variant="subtle" icon="i-lucide-user">Мой профиль</UButton>
      </div>
    </section>

    <section aria-labelledby="soon-title" class="flex flex-col gap-4">
      <h2 id="soon-title" class="flex items-center gap-2 text-xl font-semibold text-highlighted">
        Разделы сайта
        <AdminFeatureBadges id="viewer-site" />
      </h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 *:h-full">
        <UCard
          v-for="item in sections"
          :key="item.title"
          :class="item.to && 'transition hover:bg-elevated/40'"
        >
          <component :is="item.to ? NuxtLink : 'div'" :to="item.to" class="flex items-start gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
              <UIcon :name="item.icon" class="size-5" />
            </span>
            <div class="flex flex-col gap-1">
              <h3 class="flex items-center gap-2 font-semibold text-highlighted">
                {{ item.title }}
                <UBadge v-if="!item.to" color="neutral" variant="subtle" size="sm">Скоро</UBadge>
              </h3>
              <p class="text-sm text-muted">{{ item.text }}</p>
            </div>
          </component>
        </UCard>
      </div>
    </section>
  </div>
</template>
