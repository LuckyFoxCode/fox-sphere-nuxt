<script setup lang="ts">
// Unified Fox Glass brand pill for scene headers (stays crisp and readable over seasonal garlands).
withDefaults(
  defineProps<{
    subtitle?: string;
  }>(),
  { subtitle: 'luckyfoxcode · live' },
);
</script>

<template>
  <GlassFrame class="flex h-11 items-center gap-2.5 rounded-xl px-3.5">
    <IconFoxMark aria-hidden="true" class="size-5 shrink-0 text-glass-brass-soft" />
    <span class="text-xs font-bold tracking-[0.16em] text-glass-brass-text uppercase">
      Fox Sphere
    </span>
    <template v-if="subtitle">
      <span class="fox-divider h-4 w-px shrink-0" />
      <span class="text-xs font-medium text-zinc-300/85">
        {{ subtitle }}
      </span>
    </template>
  </GlassFrame>
</template>
