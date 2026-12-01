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

definePageMeta({ layout: 'site' });
useHead({ title: 'Команды' });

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
      description: meta?.description ?? 'Бот отвечает фразой в чате.',
    };
  });
  const code = (Object.keys(CODE_COMMANDS) as CodeCommandName[]).map((name): Entry => ({ name, ...CODE_COMMANDS[name] }));
  return [...code, ...text];
});

// По умолчанию показываем то, что может вызвать любой зритель
const role = ref<CommandRole | 'all'>('viewer');
const query = ref(String(useRoute().query.q ?? ''));

const matches = (entry: Entry): boolean => {
  if (role.value !== 'all' && entry.role !== role.value) return false;
  const needle = query.value.trim().toLowerCase().replace(/^[!]/, '');
  if (!needle) return true;
  const category = COMMAND_CATEGORIES.find((item) => item.id === entry.category)?.title ?? '';
  return [entry.name, ...entry.aliases, entry.description, category].some((text) => text.toLowerCase().includes(needle));
};

const groups = computed(() =>
  COMMAND_CATEGORIES.map((category) => ({
    ...category,
    entries: entries.value.filter((entry) => entry.category === category.id && matches(entry)),
  })).filter((group) => group.entries.length > 0),
);

const filters = computed(() => [
  { value: 'viewer' as const, label: COMMAND_ROLES.viewer },
  { value: 'moderator' as const, label: COMMAND_ROLES.moderator },
  { value: 'broadcaster' as const, label: COMMAND_ROLES.broadcaster },
  { value: 'all' as const, label: 'Все' },
]);
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-xl font-semibold text-highlighted">Команды</h1>
      <p class="text-sm text-muted">Пишите их в чате канала. Часть команд нужна только модераторам и стримеру.</p>
    </div>

    <UAlert v-if="problem" color="error" variant="subtle" icon="i-lucide-unplug" :description="problem" />

    <template v-if="info">
      <UInput
        v-model="query"
        type="search"
        icon="i-lucide-search"
        size="lg"
        placeholder="Найти команду: spin, рыбалка, герой"
        aria-label="Поиск по командам"
        class="w-full max-w-md"
      />

      <div class="flex flex-wrap gap-2" role="group" aria-label="Кто может вызвать команду">
        <UButton v-for="item in filters" :key="item.value" v-bind="choiceProps(role === item.value)" @click="role = item.value">
          {{ item.label }}
        </UButton>
      </div>

      <p class="text-sm text-muted">
        Команды начинаются с <code>{{ info.prefix }}</code>, например <code>{{ info.prefix }}coins</code>.
      </p>

      <p v-if="groups.length === 0" class="text-muted">Ничего не нашлось. Измените запрос или выберите «Все».</p>

      <section v-for="group in groups" :key="group.id" class="flex flex-col gap-3">
        <div class="border-b border-default pb-2">
          <h2 class="text-lg font-semibold text-highlighted">{{ group.title }}</h2>
          <p class="text-sm text-muted">{{ group.description }}</p>
        </div>
        <UCard>
          <div class="flex flex-col divide-y divide-default">
            <div v-for="entry in group.entries" :key="entry.name" class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <AdminCommandTitle :name="entry.name" :aliases="entry.aliases" :prefix="info.prefix" :role="entry.role" />
              <p class="text-sm text-muted">{{ entry.description }}</p>
            </div>
          </div>
        </UCard>
      </section>
    </template>

    <div v-else-if="!problem" class="flex flex-col gap-3">
      <USkeleton v-for="n in 3" :key="n" class="h-28 w-full" />
    </div>
  </div>
</template>
