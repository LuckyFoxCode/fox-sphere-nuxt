<script setup lang="ts">
// Полоска «всё ли работает»: сайт, база и бот зелёные или красные. Берёт тот же ответ, что и внешний монитор (/api/health).
// Сайт считается живым, раз страница открылась; 503 тоже несёт тело, по нему видно, что именно упало.
import type { Health, HealthPart } from '#shared/health';

const health = ref<Health | null>(null);
const unreachable = ref(false);

const load = async () => {
  try {
    health.value = await $fetch<Health>('/api/health');
    unreachable.value = false;
  } catch (error) {
    const body = (error as { data?: Health }).data;
    if (body && 'db' in body) {
      health.value = body;
      unreachable.value = false;
    } else {
      unreachable.value = true;
    }
  }
};
onMounted(load);
defineExpose({ load });

type Row = { label: string; color: 'success' | 'error' | 'warning' | 'neutral'; icon: string; text: string };

const part = (label: string, value: HealthPart | undefined, okText: string): Row => {
  if (value === 'ok') return { label, color: 'success', icon: 'i-lucide-check', text: okText };
  if (value === 'down') return { label, color: 'error', icon: 'i-lucide-x', text: 'не отвечает' };
  if (value === 'off') return { label, color: 'warning', icon: 'i-lucide-power-off', text: 'выключен (BOT_ENABLED)' };
  return { label, color: 'neutral', icon: 'i-lucide-loader', text: 'проверяем…' };
};

const rows = computed<Row[]>(() =>
  unreachable.value
    ? [{ label: 'Сайт', color: 'error', icon: 'i-lucide-x', text: 'не удалось проверить' }]
    : [
        { label: 'Сайт', color: 'success', icon: 'i-lucide-check', text: 'работает' },
        part('База', health.value?.db, 'работает'),
        part('Бот', health.value?.bot, 'работает'),
      ],
);
</script>

<template>
  <UCard>
    <ul class="flex flex-wrap gap-x-6 gap-y-3" aria-label="Состояние сервисов">
      <li v-for="row of rows" :key="row.label" class="flex items-center gap-2">
        <span class="text-sm font-semibold text-highlighted">{{ row.label }}</span>
        <UBadge :color="row.color" :icon="row.icon" variant="subtle" size="lg">{{ row.text }}</UBadge>
      </li>
    </ul>
  </UCard>
</template>
