<script setup lang="ts">
// Команды чата только для чтения: что умеет бот и кто может вызвать. Тексты ответов не показываем,
// они правятся в админке. Группы и описания — те же, что в админке (shared/commands.ts).
import {
  CODE_COMMANDS,
  COMMAND_CATEGORIES,
  COMMAND_ROLES,
  TEXT_COMMAND_INFO,
  type CodeCommandName,
  type CommandRole,
} from '#shared/commands';
import { commandText } from '#shared/siteText/commands';

definePageMeta({ layout: 'site' });
const { t, locale } = useSiteI18n();
useHead({ title: () => t.value.commands.title });
const texts = computed(() => commandText(locale.value));

const { info, problem, load } = usePublicInfo();
onMounted(load);

type Entry = { name: string; aliases: readonly string[]; role: CommandRole; category: string; description: string };

// Текстовые команды доступны всем зрителям; остальное задано в коде вместе с правами
const entries = computed<Entry[]>(() => {
  if (!info.value) return [];
  const text = info.value.textCommands.map((command): Entry => {
    const meta = TEXT_COMMAND_INFO[command.name];
    return {
      name: command.name,
      aliases: command.aliases,
      role: 'viewer',
      category: meta?.category ?? 'other',
      description: texts.value.description(command.name, false, meta?.description ?? t.value.commands.textFallback),
    };
  });
  const code = (Object.keys(CODE_COMMANDS) as CodeCommandName[]).map((name): Entry => ({
    name,
    ...CODE_COMMANDS[name],
    description: texts.value.description(name, true, CODE_COMMANDS[name].description),
  }));
  return [...code, ...text];
});

// По умолчанию показываем то, что может вызвать любой зритель
const role = ref<CommandRole | 'all'>('viewer');
const query = ref(String(useRoute().query.q ?? ''));

const matches = (entry: Entry): boolean => {
  if (role.value !== 'all' && entry.role !== role.value) return false;
  const needle = query.value.trim().toLowerCase().replace(/^[!]/, '');
  if (!needle) return true;
  const category = categories.value.find((item) => item.id === entry.category)?.title ?? '';
  return [entry.name, ...entry.aliases, entry.description, category].some((text) => text.toLowerCase().includes(needle));
};

const categories = computed(() =>
  COMMAND_CATEGORIES.map((category) => ({ id: category.id, ...texts.value.category(category.id, category) })),
);
const groups = computed(() =>
  categories.value.map((category) => ({
    ...category,
    entries: entries.value.filter((entry) => entry.category === category.id && matches(entry)),
  })).filter((group) => group.entries.length > 0),
);

const roleLabels = computed(() => ({
  viewer: texts.value.role('viewer', COMMAND_ROLES.viewer),
  moderator: texts.value.role('moderator', COMMAND_ROLES.moderator),
  broadcaster: texts.value.role('broadcaster', COMMAND_ROLES.broadcaster),
}));
const filters = computed(() => [
  { value: 'viewer' as const, label: roleLabels.value.viewer },
  { value: 'moderator' as const, label: roleLabels.value.moderator },
  { value: 'broadcaster' as const, label: roleLabels.value.broadcaster },
  { value: 'all' as const, label: t.value.commands.all },
]);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">{{ t.commands.title }}</h1>
      <p class="text-sm text-muted">{{ t.commands.subtitle }}</p>
    </div>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-unplug"
      :description="t.common.loadError"
      :actions="[{ label: t.common.retry, icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'subtle', onClick: load }]"
    />

    <template v-if="info">
      <UInput
        v-model="query"
        type="search"
        icon="i-lucide-search"
        size="lg"
        :placeholder="t.commands.searchPlaceholder"
        :aria-label="t.commands.searchAria"
        class="w-full max-w-md"
      />

      <div class="flex flex-wrap gap-2" role="group" :aria-label="t.commands.roleAria">
        <UButton v-for="item in filters" :key="item.value" v-bind="choiceProps(role === item.value)" @click="role = item.value">
          {{ item.label }}
        </UButton>
      </div>

      <p class="text-sm text-muted">
        {{ t.commands.prefixStart }} <code>{{ info.prefix }}</code>{{ t.commands.prefixExample }} <code>{{ info.prefix }}coins</code>.
      </p>

      <p v-if="groups.length === 0" class="text-muted">{{ t.commands.empty }}</p>

      <section v-for="group in groups" :key="group.id" class="flex flex-col gap-3">
        <div class="border-b border-default pb-2">
          <h2 class="text-lg font-semibold text-highlighted">{{ group.title }}</h2>
          <p class="text-sm text-muted">{{ group.description }}</p>
        </div>
        <UCard>
          <div class="flex flex-col divide-y divide-default">
            <div v-for="entry in group.entries" :key="entry.name" class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <AdminCommandTitle :name="entry.name" :aliases="entry.aliases" :prefix="info.prefix" :role="entry.role" :role-label="roleLabels[entry.role]" />
              <p class="text-sm text-muted">{{ entry.description }}</p>
            </div>
          </div>
        </UCard>
      </section>
    </template>

    <!-- Заглушка высотой в экран: подвал не прыгает вниз, когда приходят команды -->
    <div v-else-if="!problem" class="flex min-h-[70vh] flex-col gap-3">
      <USkeleton v-for="n in 3" :key="n" class="h-28 w-full" />
    </div>
  </div>
</template>
