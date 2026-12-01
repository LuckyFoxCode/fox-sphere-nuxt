<script setup lang="ts">
// Каркас сайта для зрителей: шапка, страница, подвал. Стиль и цвета те же, что у админки (docs/ADMIN-UI.md).
import { ru } from '@nuxt/ui/locale';
import '~/assets/css/admin.css';

useHead({ htmlAttrs: { class: 'dark', lang: 'ru' }, titleTemplate: (title) => (title ? `${title} · Foxsphere` : 'Foxsphere') });

// Цвета: выбор зрителя хранится в браузере (на сайт из базы подтягивается только админская палитра)
useAdminPalette().apply();

const { load, loaded } = useSiteUser();
onMounted(() => {
  if (!loaded.value) load();
});
</script>

<template>
  <UApp :locale="ru">
    <div class="flex min-h-screen flex-col bg-default text-default">
      <SiteHeader />
      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <slot />
      </main>
      <SiteFooter />
    </div>
  </UApp>
</template>
