<script setup lang="ts">
withDefaults(
  defineProps<{
    src?: string | null;
    alt?: string;
    size?: number;
    highlighted?: boolean;
    lazy?: boolean;
  }>(),
  {
    src: null,
    alt: '',
    size: 64,
    highlighted: false,
    lazy: false,
  },
);
</script>

<template>
  <div
    class="portrait-ring"
    :class="{ 'is-highlighted': highlighted }"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <img
      v-if="src"
      :src="src"
      :alt="alt"
      class="hero-img"
      :loading="lazy ? 'lazy' : undefined"
      :width="size"
      :height="size"
    />
    <slot v-else />
  </div>
</template>
