<script setup lang="ts">
// Шапка сайта: логотип и разделы (от 1024 px), справа Twitch, вход или меню зрителя; на узком экране разделы в панели справа (бургер).
// Место под язык сайта оставлено: переключатель появится, когда тексты будут переведены.
import { avatarLetter } from '#shared/viewerSite';
import { isNavActive, SITE_NAV } from '~/utils/siteLinks';

const { user, loaded, logout } = useSiteUser();
const christmas = useSiteChristmas();
const route = useRoute();
const path = computed(() => route.path);

// На телефоне разделы уезжают в панель справа; при переходе на другую страницу она закрывается
const drawer = ref(false);
watch(path, () => (drawer.value = false));

const menu = computed(() => {
  const groups = [[{ label: 'Мой профиль', icon: 'i-lucide-user', to: '/me' }]];
  if (user.value?.isAdmin) groups.push([{ label: 'Управление', icon: 'i-lucide-sliders-horizontal', to: '/admin' }]);
  return groups;
});
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-default bg-default/80 backdrop-blur">
    <SiteGarland v-if="christmas" />
    <div class="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
      <NuxtLink to="/" class="shrink-0" aria-label="Fox Sphere, главная">
        <SiteLogo />
      </NuxtLink>

      <nav class="hidden items-center gap-1 lg:flex" aria-label="Разделы">
        <UButton
          v-for="item in SITE_NAV"
          :key="item.to"
          :to="item.to"
          :icon="item.icon"
          color="neutral"
          :variant="isNavActive(item.to, path) ? 'subtle' : 'ghost'"
          :aria-current="isNavActive(item.to, path) ? 'page' : undefined"
          :class="isNavActive(item.to, path) && choiceProps(true).class"
        >
          {{ item.label }}
        </UButton>
      </nav>

      <div class="ms-auto flex items-center gap-2">
        <UButton
          to="https://www.twitch.tv/luckyfoxcode"
          target="_blank"
          rel="noopener"
          icon="i-lucide-twitch"
          color="neutral"
          variant="soft"
          aria-label="Смотреть на Twitch"
          class="hidden whitespace-nowrap sm:inline-flex"
        >
          <span class="hidden xl:inline">Twitch</span>
        </UButton>
        <!-- Пока не знаем, кто это, не мигаем кнопкой входа -->
        <template v-if="loaded">
          <UDropdownMenu v-if="user" :items="[...menu, [{ label: 'Выйти', icon: 'i-lucide-log-out', onSelect: logout }]]">
            <UButton color="neutral" variant="ghost" class="gap-2" :aria-label="`Меню: ${user.displayName}`">
              <UAvatar :src="user.avatar || undefined" :alt="user.displayName" :text="avatarLetter(user.displayName)" size="sm" />
              <span class="hidden max-w-40 truncate text-sm xl:inline">{{ user.displayName }}</span>
            </UButton>
          </UDropdownMenu>
          <UButton v-else to="/auth/twitch/viewer/login" external icon="i-lucide-log-in" color="neutral" variant="subtle" class="whitespace-nowrap" aria-label="Войти через Twitch">
            Войти
          </UButton>
        </template>

        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-menu"
          size="lg"
          aria-label="Открыть меню разделов"
          class="lg:hidden"
          @click="drawer = true"
        />
      </div>
    </div>

    <USlideover v-model:open="drawer" side="right" title="Разделы" description="Разделы сайта Fox Sphere" class="lg:hidden">
      <template #body>
        <nav class="flex flex-col gap-1" aria-label="Разделы">
          <UButton
            v-for="item in SITE_NAV"
            :key="item.to"
            :to="item.to"
            :icon="item.icon"
            block
            size="xl"
            color="neutral"
            :variant="isNavActive(item.to, path) ? 'subtle' : 'ghost'"
            :aria-current="isNavActive(item.to, path) ? 'page' : undefined"
            :class="['justify-start', isNavActive(item.to, path) && choiceProps(true).class]"
          >
            {{ item.label }}
          </UButton>
        </nav>
      </template>
      <template #footer>
        <UButton to="https://www.twitch.tv/luckyfoxcode" target="_blank" rel="noopener" icon="i-lucide-twitch" block size="xl" color="neutral" variant="soft">
          Смотреть на Twitch
        </UButton>
      </template>
    </USlideover>
  </header>
</template>
