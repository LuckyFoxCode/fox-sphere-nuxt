<script setup lang="ts">
// Тестовые алерты и карточки: настоящие события оверлея с придуманными данными. В базу и чат ничего не пишется.
import { TEST_EVENTS, TEST_NAME_MAX, parseTestName, type TestEventKind } from '#shared/testEvents';

defineProps<{ disabled: boolean }>();

const { act } = useAdminApi();
// Редкая вещь во время стрима, поэтому по умолчанию свёрнуто
const open = ref(false);
const username = ref('TestViewer');
const name = computed(() => parseTestName(username.value));
const groups = [
  { title: 'Алерты', items: TEST_EVENTS.filter((item) => item.group === 'alert') },
  { title: 'Карточки', items: TEST_EVENTS.filter((item) => item.group === 'card') },
];

const send = (kind: TestEventKind, label: string) =>
  act('/api/admin/stream/test', { kind, username: name.value }, `Отправлено на оверлей: ${label}`);
</script>

<template>
  <UCard :ui="{ body: open ? '' : 'hidden' }">
    <template #header>
      <button type="button" class="flex w-full items-center gap-3 text-left" :aria-expanded="open" @click="open = !open">
        <UIcon name="i-lucide-chevron-right" class="size-5 shrink-0 text-muted transition-transform" :class="open && 'rotate-90'" />
        <h2 class="flex-1 text-lg font-semibold text-highlighted">Тестовые показы</h2>
        <span class="text-sm text-muted">алерты и карточки на сцене</span>
      </button>
    </template>

    <div v-show="open" class="flex flex-col gap-4">
      <UAlert
        color="warning"
        variant="subtle"
        icon="i-lucide-monitor-play"
        description="Всё это видно на стриме, если оверлеи открыты в OBS. В базу и чат ничего не пишется."
      />
      <UFormField label="Ник на карточке">
        <UInput v-model="username" :maxlength="TEST_NAME_MAX" size="lg" class="w-full max-w-xs" />
      </UFormField>
      <div v-for="group in groups" :key="group.title">
        <h3 class="text-sm font-semibold text-muted">{{ group.title }}</h3>
        <div class="mt-2 flex flex-wrap gap-2">
          <UButton
            v-for="item in group.items"
            :key="item.kind"
            size="lg"
            color="neutral"
            variant="subtle"
            :disabled="disabled || !name"
            @click="send(item.kind, item.label)"
          >
            {{ item.label }}
          </UButton>
        </div>
      </div>
    </div>
  </UCard>
</template>
