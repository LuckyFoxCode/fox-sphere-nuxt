<script setup lang="ts">
// Карточка статуса эфира на главной: заменяет мелкую пилюлю в hero, показывает онлайн, название и категорию.
const { stream } = usePublicStream();
const { t, fill, num } = useSiteI18n();

// Озвучиваем только смену статуса эфира (в сети / офлайн / неизвестен), а не обновление числа зрителей каждые 60 с.
const statusAnnouncement = computed(() => {
  if (!stream.value) return '';
  if (stream.value.live) return t.value.home.live;
  return stream.value.live === false ? t.value.home.offline : t.value.home.unknown;
});
</script>

<template>
  <UCard class="h-full" :ui="{ body: 'flex h-full items-center' }">
    <span class="sr-only" aria-live="polite">{{ statusAnnouncement }}</span>

    <div v-if="!stream" class="flex w-full items-center justify-between gap-4">
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div class="flex items-center gap-2">
          <USkeleton class="size-2.5 shrink-0 rounded-full" />
          <USkeleton class="h-5 w-40" />
        </div>
        <USkeleton class="h-4 w-3/4 max-w-sm" />
      </div>
      <USkeleton class="hidden h-10 w-28 shrink-0 rounded-md sm:block" />
    </div>

    <div v-else class="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            class="size-2.5 shrink-0 rounded-full"
            :class="stream.live ? 'animate-pulse bg-error motion-reduce:animate-none' : 'bg-accented'"
            aria-hidden="true"
          />
          <h2 class="text-base font-semibold text-highlighted">
            {{ stream.live ? t.home.live : stream.live === false ? t.home.offline : t.home.unknown }}
          </h2>
          <template v-if="stream.live">
            <span class="text-sm text-muted" aria-hidden="true">·</span>
            <span class="text-sm font-medium text-default tabular-nums">
              {{ fill(t.home.watching, { n: num(stream.viewers) }) }}
            </span>
          </template>
        </div>

        <template v-if="stream.live">
          <p class="line-clamp-2 text-sm font-medium text-default break-words" dir="auto">
            {{ stream.title || t.home.noTitle }}
          </p>
          <p class="truncate text-sm text-muted" dir="auto">
            {{ stream.game || t.home.noGame }}
          </p>
        </template>
        <p v-else class="text-sm text-muted">
          {{ stream.live === false ? t.home.offlineText : t.home.unknownText }}
        </p>
      </div>

      <UButton
        v-if="stream.live"
        to="https://www.twitch.tv/luckyfoxcode"
        target="_blank"
        rel="noopener"
        icon="i-lucide-twitch"
        trailing-icon="i-lucide-arrow-up-right"
        size="lg"
        color="primary"
        variant="solid"
        :aria-label="t.header.watchOnTwitch"
        class="shrink-0 self-start sm:self-center"
      >
        {{ t.home.watch }}
      </UButton>
      <UButton
        v-else-if="stream.live === null"
        to="https://www.twitch.tv/luckyfoxcode"
        target="_blank"
        rel="noopener"
        icon="i-lucide-twitch"
        trailing-icon="i-lucide-arrow-up-right"
        size="lg"
        color="neutral"
        variant="subtle"
        class="shrink-0 self-start sm:self-center"
      >
        {{ t.home.openTwitch }}
      </UButton>
    </div>
  </UCard>
</template>
