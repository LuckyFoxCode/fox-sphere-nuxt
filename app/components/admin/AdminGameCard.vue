<script setup lang="ts">
// Карточка игры на странице «Игры»: что это и зачем, команды чата и ссылки. Слот по умолчанию виден
// всегда, слот `details` свёрнут, чтобы страница оставалась короткой.
import { CODE_COMMANDS, type CodeCommandName } from '#shared/commands';
import type { SiteLocale } from '#shared/siteLocale';
import { commandText } from '#shared/siteText/commands';
import { UI_TEXT } from '#shared/siteText/games';

// locale — язык сайта для зрителей; админка не передаёт его и остаётся русской
const props = withDefaults(defineProps<{
  title: string;
  icon: string;
  summary: string;
  /** id из shared/features.ts для ярлыков */
  feature?: string;
  commands?: readonly CodeCommandName[];
  /** Префикс команд; пока не загружен, команды не показываются */
  prefix: string;
  links?: readonly { label: string; to: string; icon: string }[];
  locale?: SiteLocale;
}>(), { locale: 'ru' });
const ui = computed(() => UI_TEXT[props.locale]);
const hint = (name: CodeCommandName): string =>
  commandText(props.locale).description(name, true, CODE_COMMANDS[name].description);

const open = ref(false);
</script>

<template>
  <UCard :ui="{ root: 'flex flex-col', body: 'flex-1' }">
    <template #header>
      <div class="flex items-start gap-3">
        <div class="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <UIcon :name="icon" class="size-5" />
        </div>
        <div class="min-w-0">
          <h2 class="flex flex-wrap items-center gap-2 text-lg font-semibold text-highlighted">
            {{ title }}
            <AdminFeatureBadges v-if="feature" :id="feature" />
          </h2>
          <p class="text-sm text-muted">{{ summary }}</p>
        </div>
      </div>
    </template>

    <div class="flex h-full flex-col gap-4">
      <slot />

      <div v-if="prefix && commands?.length" class="flex flex-wrap gap-2">
        <UBadge
          v-for="name in commands"
          :key="name"
          color="neutral"
          variant="outline"
          class="font-mono"
          :title="hint(name)"
        >
          {{ prefix }}{{ name }}
        </UBadge>
      </div>

      <div class="mt-auto flex flex-wrap items-center gap-2">
        <UButton
          color="neutral"
          variant="subtle"
          :trailing-icon="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          :aria-expanded="open"
          @click="open = !open"
        >
          {{ open ? ui.less : ui.more }}
        </UButton>
        <UButton
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          :icon="link.icon"
          trailing-icon="i-lucide-arrow-right"
          color="neutral"
          variant="ghost"
        >
          {{ link.label }}
        </UButton>
      </div>

      <UCollapsible :open="open">
        <template #content>
          <div class="flex flex-col gap-4 border-t border-default pt-4">
            <slot name="details" />
          </div>
        </template>
      </UCollapsible>
    </div>
  </UCard>
</template>
