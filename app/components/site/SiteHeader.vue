<script setup lang="ts">
// Шапка сайта: логотип и разделы слева, справа вход или меню зрителя (аватарка, ник).
// Место под язык сайта оставлено: переключатель появится, когда тексты будут переведены.
import { avatarLetter } from '#shared/viewerSite';
import { isNavActive, SITE_NAV } from '~/utils/siteLinks';

const { user, loaded, logout } = useSiteUser();
const route = useRoute();

// На телефоне разделы прячутся в выпадающее меню
const navMenu = computed(() => [
  SITE_NAV.map((item) => ({
    label: item.label,
    icon: item.icon,
    to: item.to,
    active: isNavActive(item.to, route.path),
  })),
]);

const menu = computed(() => {
  const groups = [[{ label: 'Мой профиль', icon: 'i-lucide-user', to: '/me' }]];
  if (user.value?.isAdmin) groups.push([{ label: 'Управление', icon: 'i-lucide-sliders-horizontal', to: '/admin' }]);
  return groups;
});
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-default bg-default/80 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
      <NuxtLink to="/" class="shrink-0" aria-label="Fox Sphere, главная">
        <SiteLogo />
      </NuxtLink>

      <nav class="hidden items-center gap-1 sm:flex" aria-label="Разделы">
        <UButton
          v-for="item in SITE_NAV"
          :key="item.to"
          :to="item.to"
          :icon="item.icon"
          color="neutral"
          :variant="isNavActive(item.to, route.path) ? 'subtle' : 'ghost'"
          :aria-current="isNavActive(item.to, route.path) ? 'page' : undefined"
          :class="isNavActive(item.to, route.path) && choiceProps(true).class"
        >
          {{ item.label }}
        </UButton>
      </nav>

      <UDropdownMenu :items="navMenu" class="sm:hidden">
        <UButton color="neutral" variant="ghost" icon="i-lucide-menu" aria-label="Разделы сайта" class="sm:hidden" />
      </UDropdownMenu>

      <div class="ms-auto flex items-center gap-2">
        <UButton
          to="https://www.twitch.tv/luckyfoxcode"
          target="_blank"
          rel="noopener"
          icon="i-lucide-twitch"
          color="neutral"
          variant="soft"
          aria-label="Смотреть на Twitch"
          class="whitespace-nowrap"
        >
          <span class="hidden md:inline">Twitch</span>
        </UButton>
        <!-- Пока не знаем, кто это, не мигаем кнопкой входа -->
        <template v-if="loaded">
          <UDropdownMenu v-if="user" :items="[...menu, [{ label: 'Выйти', icon: 'i-lucide-log-out', onSelect: logout }]]">
            <UButton color="neutral" variant="ghost" class="gap-2" :aria-label="`Меню: ${user.displayName}`">
              <UAvatar :src="user.avatar || undefined" :alt="user.displayName" :text="avatarLetter(user.displayName)" size="sm" />
              <span class="hidden max-w-40 truncate text-sm sm:inline">{{ user.displayName }}</span>
            </UButton>
          </UDropdownMenu>
          <UButton v-else to="/auth/twitch/viewer/login" external icon="i-lucide-log-in" color="neutral" variant="subtle" class="whitespace-nowrap" aria-label="Войти через Twitch">
            Войти
          </UButton>
        </template>
      </div>
    </div>
  </header>
</template>
