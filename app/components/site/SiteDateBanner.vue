<script setup lang="ts">
// Плашки праздников и личных дат на главной: стоят справа от статуса эфира, ссылок нет.
const items = useSiteDates();
</script>

<template>
  <UCard v-for="item in items" :key="item.id" class="h-full" :ui="{ body: 'flex h-full items-center' }">
    <div class="flex w-full items-center gap-4">
      <UIcon :name="item.icon" class="size-9 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <h2 class="text-base font-semibold text-highlighted">{{ item.title }}</h2>
        <p class="text-sm text-muted">{{ item.text }}</p>
      </div>
    </div>
  </UCard>
</template>
