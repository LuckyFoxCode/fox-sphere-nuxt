<script setup lang="ts">
// Каркас сайта для зрителей: шапка, страница, подвал. Стиль и цвета те же, что у админки (docs/ADMIN-UI.md).
import { en, ru, uk } from '@nuxt/ui/locale';
import '~/assets/css/admin.css';

const { locale } = useSiteI18n();
useHead({ htmlAttrs: { class: 'dark', lang: locale }, titleTemplate: (title) => (title ? `${title} · Foxsphere` : 'Foxsphere') });

// Цвета: у зрителя хранятся в браузере, у стримера дополнительно синхронизируются с базой админки
const palette = useAdminPalette();
palette.apply();
// Подписи самих компонентов (пагинация, поиск и т. п.) тоже на языке сайта
const uiLocale = computed(() => ({ ru, en, uk })[locale.value]);

const { user, load, loaded } = useSiteUser();
// Праздничная тема: тот же переключатель, что у оверлея; на сайте достаточно прочитать его один раз
const christmas = useSiteChristmas();
const seasons = useSeasons();
const birthday = computed(() => seasons.active('birthday'));
const affiliate = computed(() => seasons.active('affiliate'));
const confetti = computed(() => birthday.value ?? affiliate.value);
const valentine = computed(() => seasons.active('valentine'));
onMounted(() => {
  void seasons.refresh();
  const ready = loaded.value ? Promise.resolve() : load();
  void ready.then(() => {
    if (user.value?.isAdmin) void palette.load();
  });
});
</script>

<template>
  <UApp :locale="uiLocale">
    <div class="flex min-h-screen flex-col bg-default text-default">
      <SiteHeader />
      <main class="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <slot />
      </main>
      <SiteFooter />
      <SiteSnow v-if="christmas === 'full'" />
      <SiteConfetti v-if="confetti" :full="confetti === 'full'" />
      <SiteHearts v-if="valentine === 'full'" />
    </div>
  </UApp>
</template>
