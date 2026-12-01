<script setup lang="ts">
// Плитка с числом: подпись сверху, значение снизу, всё по левому краю. Один вид для всех разделов админки.
defineProps<{ label: string; value: number | string; hint?: string }>();
</script>

<template>
  <UCard>
    <dt class="text-sm text-muted">{{ label }}</dt>
    <dd class="mt-1 text-3xl font-semibold text-highlighted tabular-nums">
      {{ typeof value === 'number' ? formatNumber(value) : value }}
    </dd>
    <p v-if="hint" class="mt-1 text-sm text-muted">{{ hint }}</p>
  </UCard>
</template>
