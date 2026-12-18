<script setup lang="ts">
// История заметных обновлений сайта и бота для зрителей. Список релизов — в shared/changelog.ts.
import { CHANGELOG, type ChangelogKind } from '#shared/changelog';
import { INTL_LOCALES } from '#shared/siteLocale';

definePageMeta({ layout: 'site' });
const { t, locale } = useSiteI18n();
useHead({ title: () => t.value.changelog.title });

const KIND_COLORS: Record<ChangelogKind, 'success' | 'info' | 'warning'> = {
  added: 'success',
  improved: 'info',
  fixed: 'warning',
};

const formatReleaseDate = (date: string): string =>
  new Intl.DateTimeFormat(INTL_LOCALES[locale.value], { dateStyle: 'medium' }).format(new Date(`${date}T12:00:00Z`));
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6">
    <div>
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.changelog.title }}</h1>
      <p class="mt-1 text-sm text-muted">{{ t.changelog.lead }}</p>
    </div>

    <div class="flex flex-col gap-4">
      <UCard v-for="(entry, index) in CHANGELOG" :key="entry.version">
        <template #header>
          <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
            <div class="flex items-center gap-2.5">
              <UBadge :color="index === 0 ? 'primary' : 'neutral'" variant="subtle" class="shrink-0 tabular-nums">v{{ entry.version }}</UBadge>
              <h2 class="text-base font-semibold text-highlighted">{{ entry.title[locale] }}</h2>
            </div>
            <time :datetime="entry.date" class="shrink-0 text-xs text-muted">{{ formatReleaseDate(entry.date) }}</time>
          </div>
        </template>

        <ul class="flex flex-col gap-3 text-sm text-default">
          <li v-for="(item, itemIndex) in entry.items" :key="itemIndex" class="flex flex-col items-start gap-1.5 sm:flex-row sm:gap-3">
            <UBadge :color="KIND_COLORS[item.kind]" variant="soft" size="md" class="shrink-0 justify-center sm:mt-0.5 sm:w-28">
              {{ t.changelog.kinds[item.kind] }}
            </UBadge>
            <span class="min-w-0 leading-relaxed">{{ item.text[locale] }}</span>
          </li>
        </ul>
      </UCard>
    </div>
  </div>
</template>
