<script setup lang="ts">
import { computed } from 'vue';

export type GlassSurface = 'panel' | 'strong' | 'row' | 'pill';
export type GlassTag = 'div' | 'header' | 'aside' | 'section' | 'article' | 'li';

const {
  surface = 'panel',
  highlight = false,
  as = 'div',
} = defineProps<{
  /** Тип поверхности Fox Glass; выбирается по роли элемента на сцене. */
  surface?: GlassSurface;
  /** Усиливает поверхность и добавляет латунную подсветку (например, highlight-сообщение чата). */
  highlight?: boolean;
  /** HTML-тег контейнера. */
  as?: GlassTag;
}>();

const SURFACE_CLASSES: Record<GlassSurface, string> = {
  panel: 'fox-glass',
  strong: 'fox-glass-strong',
  row: 'fox-glass-row',
  pill: 'fox-glass-pill',
};

const frameClasses = computed(() => [
  'relative font-rubik text-zinc-100',
  highlight ? 'fox-glass-strong ring-1 ring-amber-200/45' : SURFACE_CLASSES[surface],
]);
</script>

<template>
  <component :is="as" :class="frameClasses">
    <slot />
  </component>
</template>
