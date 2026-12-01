<script setup lang="ts">
// Плитка с числом: подпись сверху, значение снизу, всё по левому краю. Один вид для всех разделов админки.
// tone красит значение: success для прихода, error для расхода.
defineProps<{ label: string; value: number | string; hint?: string; tone?: 'success' | 'error' }>();
</script>

<template>
  <UCard>
    <dt class="text-sm text-muted">{{ label }}</dt>
    <dd
      class="mt-1 text-3xl font-semibold tabular-nums"
      :class="tone === 'success' ? 'text-success' : tone === 'error' ? 'text-error' : 'text-highlighted'"
    >
      {{ typeof value === 'number' ? formatNumber(value) : value }}
    </dd>
    <p v-if="hint" class="mt-1 text-sm text-muted">{{ hint }}</p>
  </UCard>
</template>
