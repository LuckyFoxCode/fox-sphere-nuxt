<script setup lang="ts">
// Какие данные зрителей хранит сайт. Короткая и честная: правьте текст вместе с кодом (shared/siteText/).
definePageMeta({ layout: 'site' });
const { t } = useSiteI18n();
useHead({ title: () => t.value.privacy.title });
</script>

<template>
  <article class="mx-auto flex max-w-2xl flex-col gap-4 text-sm text-default">
    <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.privacy.title }}</h1>
    <p class="text-muted">{{ t.privacy.lead }}</p>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">{{ t.privacy.storedTitle }}</h2>
    <ul class="list-disc space-y-1 ps-5">
      <li v-for="item in t.privacy.stored" :key="item">{{ item }}</li>
    </ul>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">{{ t.privacy.loginTitle }}</h2>
    <p>{{ t.privacy.login }}</p>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">{{ t.privacy.extensionTitle }}</h2>
    <p>{{ t.privacy.extension }}</p>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">{{ t.privacy.seenTitle }}</h2>
    <p>{{ t.privacy.seen }}</p>

    <h2 class="mt-2 text-lg font-semibold text-highlighted">{{ t.privacy.deleteTitle }}</h2>
    <p>{{ t.privacy.delete }}</p>

    <p class="text-xs text-muted">{{ t.privacy.unofficial }}</p>
  </article>
</template>
