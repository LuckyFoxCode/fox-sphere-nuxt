<script setup lang="ts">
// Каркас сайта для зрителей: шапка, страница, подвал. Стиль и цвета те же, что у админки (docs/ADMIN-UI.md).
import { en, ru, uk } from '@nuxt/ui/locale';
import '~/assets/css/admin.css';
import { affiliateYears } from '#shared/channelDates';

const { locale } = useSiteI18n();
useHead({ htmlAttrs: { class: 'dark', lang: locale }, titleTemplate: (title) => (title ? `${title} · Foxsphere` : 'Foxsphere') });

// Цвета: выбор зрителя хранится в браузере (на сайт из базы подтягивается только админская палитра)
useAdminPalette().apply();
// Подписи самих компонентов (пагинация, поиск и т. п.) тоже на языке сайта
const uiLocale = computed(() => ({ ru, en, uk })[locale.value]);

const { load, loaded } = useSiteUser();
// Праздничная тема: тот же переключатель, что у оверлея; на сайте достаточно прочитать его один раз
const christmas = useSiteChristmas();
const seasons = useSeasons();
const birthday = computed(() => seasons.active('birthday'));
const affiliate = computed(() => (affiliateYears(new Date()) >= 1 ? seasons.active('affiliate') : null));
const confetti = computed(() => birthday.value ?? affiliate.value);
const valentine = computed(() => seasons.active('valentine'));
onMounted(() => {
  if (!loaded.value) load();
  void seasons.refresh();
});
</script>

<template>
  <UApp :locale="uiLocale">
    <div class="flex min-h-screen flex-col bg-default text-default">
      <SiteHeader />
      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <slot />
      </main>
      <SiteFooter />
      <SiteSnow v-if="christmas === 'full'" />
      <SiteConfetti v-if="confetti" :full="confetti === 'full'" />
      <SiteHearts v-if="valentine === 'full'" />
    </div>
  </UApp>
</template>
