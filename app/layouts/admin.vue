<script setup lang="ts">
// Каркас админки: боковое меню разделов и страница справа. Новый раздел — пункт в `sections`.
import { ru } from '@nuxt/ui/locale';
import type { AdminViewer, AdminViewers } from '#shared/viewers';
import '~/assets/css/admin.css';

// Тема всегда тёмная (colorMode в Nuxt UI выключен). Панель занимает весь экран и прокручивается внутри,
// поэтому у самой страницы прокрутки нет (иначе в dev её добавляет элемент Nuxt DevTools)
useHead({
  htmlAttrs: { class: 'dark', lang: 'ru' },
  bodyAttrs: { class: 'overflow-hidden' },
  title: 'Админка · fox-sphere',
});

const sections = [
  { label: 'Пульт эфира', icon: 'i-lucide-radio', to: '/admin', exact: true },
  { label: 'Игры', icon: 'i-lucide-gamepad-2', to: '/admin/games' },
  { label: 'Команды', icon: 'i-lucide-terminal', to: '/admin/commands' },
  { label: 'Зрители', icon: 'i-lucide-users', to: '/admin/viewers' },
  { label: 'Экономика', icon: 'i-lucide-coins', to: '/admin/economy' },
  { label: 'События', icon: 'i-lucide-party-popper', to: '/admin/events' },
  { label: 'Настройки', icon: 'i-lucide-settings', to: '/admin/settings' },
];
// Обычные переходы с перезагрузкой: стили админки не должны ехать на другие страницы
const links = [{ label: 'Оверлеи', icon: 'i-lucide-layers', to: '/overlays', external: true }];

const palette = useAdminPalette();
palette.apply();
onMounted(palette.load);

const version = useAppVersion();
const login = useAdminLogin();
const { act } = useAdminApi();
const logout = async () => {
  if (await act('/api/admin/logout', undefined, 'Вы вышли')) await navigateTo('/admin/login');
};

// Поиск по ⌘K (на Windows Ctrl+K): разделы, вкладки настроек, зрители по нику и выход
const settingsTab = useCookie<string>('admin-settings-tab', { default: () => 'scene', maxAge: 31536000 });
const openSettings = async (tab: string) => {
  settingsTab.value = tab;
  await navigateTo('/admin/settings');
};
const searchTerm = ref('');
const viewers = ref<AdminViewer[]>([]);
let viewersAsked = false;
// Зрителей грузим один раз, когда в поиск что-то вписали: открытие палитры ничего не стоит
watch(searchTerm, async (term) => {
  if (term.trim().length < 2 || viewersAsked) return;
  viewersAsked = true;
  try {
    viewers.value = (await $fetch<AdminViewers>('/api/admin/viewers')).viewers;
  } catch {
    viewersAsked = false;
  }
});
const searchGroups = computed(() => [
  { id: 'sections', label: 'Разделы', items: sections.map((item) => ({ label: item.label, icon: item.icon, to: item.to })) },
  {
    id: 'settings',
    label: 'Настройки',
    items: [
      { label: 'Настройки: виджеты сцены', icon: 'i-lucide-layers', onSelect: () => openSettings('scene') },
      { label: 'Настройки: язык и подключения бота', icon: 'i-lucide-bot', onSelect: () => openSettings('bot') },
      { label: 'Настройки: палитра и резервные копии', icon: 'i-lucide-sliders-horizontal', onSelect: () => openSettings('panel') },
    ],
  },
  {
    id: 'viewers',
    label: 'Зрители',
    items: viewers.value.map((viewer) => ({
      label: viewer.username,
      suffix: `${formatNumber(viewer.coins)} монет`,
      icon: 'i-lucide-user',
      to: `/admin/viewers/${viewer.id}`,
    })),
  },
  { id: 'actions', label: 'Действия', items: [{ label: 'Выйти', icon: 'i-lucide-log-out', onSelect: logout }] },
]);
</script>

<template>
  <UApp :locale="ru">
    <!-- Размеры в rem: развёрнутое меню 14, свёрнутая полоска с иконками 4.5. Состояние запоминается в cookie -->
    <UDashboardGroup unit="rem">
      <UDashboardSidebar collapsible :default-size="14" :collapsed-size="4.5">
        <template #header="{ collapsed }">
          <div class="flex w-full items-center">
            <!-- Логотип: плитка с лапой цвета акцента. В свёрнутой полоске места только под кнопку разворота -->
            <NuxtLink v-if="!collapsed" to="/admin" class="flex items-center gap-2.5" aria-label="fox-sphere, пульт эфира">
              <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                <UIcon name="i-lucide-paw-print" class="size-5" />
              </span>
              <span class="text-lg font-bold text-highlighted">fox-sphere</span>
            </NuxtLink>
            <UDashboardSidebarCollapse :class="collapsed ? 'mx-auto' : 'ms-auto'" />
          </div>
        </template>

        <template #default="{ collapsed }">
          <UDashboardSearchButton :collapsed="collapsed" color="neutral" variant="subtle" label="Поиск" />
          <UNavigationMenu :items="sections" :collapsed="collapsed" orientation="vertical" tooltip />
          <UNavigationMenu :items="links" :collapsed="collapsed" orientation="vertical" tooltip class="mt-auto" />
        </template>

        <template #footer="{ collapsed }">
          <div class="flex w-full flex-col gap-2">
            <div v-if="!collapsed" class="flex w-full items-center justify-between gap-2">
              <span class="truncate text-sm text-muted">{{ login }}</span>
              <UButton color="neutral" variant="ghost" icon="i-lucide-log-out" @click="logout">Выйти</UButton>
            </div>
            <UButton v-else color="neutral" variant="ghost" icon="i-lucide-log-out" class="mx-auto" aria-label="Выйти" @click="logout" />
            <span class="text-center text-xs text-muted">{{ collapsed ? `v${version}` : `Версия ${version}` }}</span>
          </div>
        </template>
      </UDashboardSidebar>

      <UDashboardSearch
        v-model:search-term="searchTerm"
        :groups="searchGroups"
        :color-mode="false"
        placeholder="Куда перейти или кого найти…"
      />

      <slot />
    </UDashboardGroup>
  </UApp>
</template>
