<script setup lang="ts">
// Плашки праздников и личных дат на главной: стоят справа от статуса эфира, ссылок нет.
const items = useSiteDates();
</script>

<template>
  <UCard v-for="item in items" :key="item.id" :ui="{ root: 'ring-primary/40' }">
    <div class="flex items-center gap-4">
      <UIcon :name="item.icon" class="size-9 shrink-0 text-primary" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <span class="text-lg font-semibold text-highlighted">{{ item.title }}</span>
        <span class="text-sm text-muted">{{ item.text }}</span>
      </div>
    </div>
  </UCard>
</template>
