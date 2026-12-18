<script setup lang="ts">
// Плитка с числом: подпись сверху, значение снизу, всё по левому краю. Один вид для всех разделов админки.
// tone красит значение: success для прихода, error для расхода.
// Корень это один div с dt и dd внутри списка dl: так разметка проходит проверку доступности (UCard добавил бы лишние обёртки).
defineProps<{ label: string; value: number | string; hint?: string; tone?: 'success' | 'error' }>();
</script>

<template>
  <div class="flex flex-col justify-between rounded-lg bg-default p-3 ring ring-default sm:p-6">
    <dt class="text-sm text-muted">{{ label }}</dt>
    <dd
      class="mt-1 text-2xl font-semibold sm:text-3xl tabular-nums"
      :class="tone === 'success' ? 'text-success' : tone === 'error' ? 'text-error' : 'text-highlighted'"
    >
      {{ typeof value === 'number' ? formatNumber(value) : value }}
    </dd>
    <dd v-if="hint" class="mt-1 text-sm text-muted">{{ hint }}</dd>
  </div>
</template>
