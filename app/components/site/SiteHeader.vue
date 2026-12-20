<script setup lang="ts">
// Шапка сайта: логотип и разделы (от 1024 px), справа Twitch, вход или меню зрителя; на узком экране разделы в панели справа (бургер).
import { avatarLetter } from '#shared/viewerSite';
import { isNavActive, SITE_NAV } from '~/utils/siteLinks';

const { user, loaded, logout } = useSiteUser();
const { t, fill } = useSiteI18n();
const christmas = useSiteChristmas();
const route = useRoute();
const path = computed(() => route.path);
// На десктопе логотип уже ведёт на главную: убираем дубль
const desktopNav = SITE_NAV.filter((item) => item.to !== '/');

// На телефоне разделы уезжают в панель справа; при переходе на другую страницу она закрывается
const drawer = ref(false);
watch(path, () => (drawer.value = false));

const menu = computed(() => {
  const groups = [[{ label: t.value.header.myProfile, icon: 'i-lucide-user', to: '/me' }]];
  if (user.value?.isAdmin) groups.push([{ label: t.value.header.manage, icon: 'i-lucide-sliders-horizontal', to: '/admin' }]);
  return groups;
});
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-default bg-default/80 backdrop-blur">
    <SiteGarland v-if="christmas" />
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4">
      <NuxtLink to="/" class="shrink-0" :aria-label="t.header.homeAria">
        <SiteLogo />
      </NuxtLink>

      <nav class="hidden items-center gap-1 lg:flex" :aria-label="t.header.sections">
        <UButton
          v-for="item in desktopNav"
          :key="item.to"
          :to="item.to"
          :icon="item.icon"
          color="neutral"
          :variant="isNavActive(item.to, path) ? 'subtle' : 'ghost'"
          :aria-current="isNavActive(item.to, path) ? 'page' : undefined"
          :ui="{ leadingIcon: 'size-4' }"
          :class="isNavActive(item.to, path) ? choiceProps(true).class : 'transition-colors hover:text-primary'"
        >
          {{ t.nav[item.id] }}
        </UButton>
      </nav>

      <div class="flex shrink-0 items-center gap-1 sm:gap-2">
        <UTooltip :text="t.header.watchOnTwitch">
          <UButton
            to="https://www.twitch.tv/luckyfoxcode"
            target="_blank"
            rel="noopener"
            icon="i-lucide-twitch"
            color="neutral"
            variant="ghost"
            :aria-label="t.header.watchOnTwitch"
            class="hidden transition-colors hover:bg-primary/10 hover:text-primary sm:inline-flex"
          />
        </UTooltip>
        <SiteLocaleSwitch />
        <!-- Пока не знаем, кто это, держим заглушку, чтобы правая часть шапки не прыгала -->
        <template v-if="loaded">
          <UDropdownMenu v-if="user" :items="[...menu, [{ label: t.header.logout, icon: 'i-lucide-log-out', onSelect: logout }]]">
            <UButton color="neutral" variant="ghost" class="gap-2" :aria-label="fill(t.header.menuOf, { name: user.displayName })">
              <UAvatar :src="user.avatar || undefined" :alt="user.displayName" :text="avatarLetter(user.displayName)" size="sm" />
              <span class="hidden max-w-40 truncate text-sm xl:inline">{{ user.displayName }}</span>
            </UButton>
          </UDropdownMenu>
          <UButton
            v-else
            to="/auth/twitch/viewer/login"
            external
            icon="i-lucide-log-in"
            color="neutral"
            variant="subtle"
            class="min-w-11 justify-center whitespace-nowrap min-[380px]:min-w-0"
            :aria-label="t.header.loginAria"
          >
            <span class="hidden min-[380px]:inline">{{ t.header.login }}</span>
          </UButton>
        </template>
        <USkeleton v-else class="h-9 w-20 rounded-md" aria-hidden="true" />

        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-menu"
          size="lg"
          :aria-label="t.header.openMenu"
          class="min-w-11 justify-center lg:hidden"
          @click="drawer = true"
        />
      </div>
    </div>

    <USlideover
      v-model:open="drawer"
      side="right"
      :title="t.header.sections"
      :description="t.header.sectionsDescription"
      :close="{ class: 'min-w-11 justify-center' }"
      class="lg:hidden"
    >
      <template #body>
        <nav class="flex flex-col gap-1" :aria-label="t.header.sections">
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
            {{ t.nav[item.id] }}
          </UButton>
        </nav>
      </template>
      <template #footer>
        <UButton to="https://www.twitch.tv/luckyfoxcode" target="_blank" rel="noopener" icon="i-lucide-twitch" block size="xl" color="neutral" variant="soft">
          {{ t.header.watchOnTwitch }}
        </UButton>
      </template>
    </USlideover>
  </header>
</template>
