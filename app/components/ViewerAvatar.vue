<script setup lang="ts">
// Аватарка зрителя: картинка Twitch, а если её нет или она не загрузилась, плитка с первой буквой ника.
const props = defineProps<{ src?: string; name: string; alt?: string }>();
const failed = ref(false);
watch(() => props.src, () => (failed.value = false));
const letter = computed(() => (props.name.trim()[0] ?? '?').toUpperCase());
</script>

<template>
  <img
    v-if="src && !failed"
    :src="src"
    :alt="alt || `Аватарка ${name}`"
    class="size-[4.5rem] shrink-0 rounded-2xl object-cover ring-1 ring-primary/30"
    width="72"
    height="72"
    referrerpolicy="no-referrer"
    @error="failed = true"
  />
  <div
    v-else
    class="flex size-[4.5rem] shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-3xl font-bold text-primary ring-1 ring-primary/30"
    aria-hidden="true"
  >
    {{ letter }}
  </div>
</template>
