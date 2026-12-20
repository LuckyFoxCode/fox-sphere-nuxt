<script setup lang="ts">
// Подвал: подпись автора, копирайт с версией и ссылки. Оговорка про Twitch нужна, пока сайт использует его вход.
import { SOCIAL_KINDS } from '#shared/socials';

const version = useAppVersion();
const year = new Date().getFullYear();
const { links, load } = useSocials();
const christmas = useSiteChristmas();
const { t } = useSiteI18n();
onMounted(load);
</script>

<template>
  <footer class="relative z-10 border-t border-default">
    <SiteTree v-if="christmas" />
    <div class="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-col gap-1 text-sm">
        <p class="text-default">
          {{ t.footer.madeWith }}
          <!-- Закрашенное сердце: иконка из набора рисуется контуром -->
          <svg class="heart-beat inline-block size-4 text-error" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          {{ t.footer.inUkraine }}
          <a class="underline underline-offset-2 transition-colors hover:text-primary" href="https://www.twitch.tv/luckyfoxcode" target="_blank" rel="noopener">LuckyFoxCode</a>
        </p>
        <p class="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
          <span>© {{ year }} Foxsphere · {{ t.footer.notAffiliated }} ·</span>
          <NuxtLink
            to="/changelog"
            class="inline-block rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary tabular-nums transition-colors hover:bg-primary/20"
          >
            v{{ version }}
          </NuxtLink>
        </p>
      </div>

      <nav class="flex flex-wrap items-center gap-1" :aria-label="t.footer.links">
        <!-- Подсказка над иконкой: подпись, которую стример задал в админке -->
        <UTooltip v-for="link in links ?? []" :key="link.url" :text="link.label" :content="{ side: 'top' }">
          <UButton
            :to="link.url"
            :icon="SOCIAL_KINDS[link.kind].icon"
            :aria-label="link.label"
            target="_blank"
            rel="noopener"
            color="neutral"
            variant="ghost"
            size="sm"
            class="transition-colors hover:bg-primary/10 hover:text-primary"
          />
        </UTooltip>
        <UButton
          to="/changelog"
          icon="i-lucide-sparkles"
          color="neutral"
          variant="soft"
          size="sm"
          :ui="{ leadingIcon: 'text-primary fill-primary' }"
          class="transition-colors hover:bg-primary/10 hover:text-primary"
        >
          {{ t.footer.changelog }}
        </UButton>
        <UButton to="/privacy" color="neutral" variant="link" size="sm" class="transition-colors hover:text-primary">{{ t.footer.privacy }}</UButton>
      </nav>
    </div>
  </footer>
</template>
