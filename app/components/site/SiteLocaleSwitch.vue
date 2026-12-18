<script setup lang="ts">
// Переключатель языка сайта в шапке: короткий код выбранного языка и список из трёх.
import { LOCALE_NAMES, SITE_LOCALES } from '#shared/siteLocale';

const { locale, t, setLocale } = useSiteI18n();

const items = computed(() => [
  SITE_LOCALES.map((code) => ({
    label: LOCALE_NAMES[code].name,
    type: 'checkbox' as const,
    checked: locale.value === code,
    onSelect: () => setLocale(code),
  })),
]);
</script>

<template>
  <UDropdownMenu :items="items">
    <UButton color="neutral" variant="ghost" icon="i-lucide-languages" class="min-w-11 justify-center whitespace-nowrap transition-colors hover:bg-primary/10 hover:text-primary sm:min-w-0" :aria-label="t.header.language">
      <span class="hidden sm:inline">{{ LOCALE_NAMES[locale].short }}</span>
    </UButton>
  </UDropdownMenu>
</template>
