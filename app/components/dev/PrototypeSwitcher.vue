<script setup lang="ts">
// Reusable floating bottom switcher bar for UI prototypes (prototype skill, UI.md).
// Hidden in production builds so a stray merge never ships it to viewers.
export interface SwitcherItem {
  key: string;
  label: string;
  hint?: string;
}

const props = defineProps<{
  items: readonly SwitcherItem[];
  current: string;
}>();

const emit = defineEmits<{
  select: [key: string];
}>();

const isDev = import.meta.dev;

const currentIndex = computed(() => {
  const index = props.items.findIndex((item) => item.key === props.current);
  return index >= 0 ? index : 0;
});

const currentItem = computed(() => props.items[currentIndex.value]);

const step = (delta: number) => {
  const total = props.items.length;
  if (!total) return;
  const nextIndex = (currentIndex.value + delta + total) % total;
  const next = props.items[nextIndex];
  if (next) emit('select', next.key);
};

const onKeydown = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable)
  ) {
    return;
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    step(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    step(1);
  }
};

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div
    v-if="isDev"
    class="pointer-events-auto fixed bottom-2.5 left-1/2 z-50 flex max-w-[96vw] -translate-x-1/2 items-center gap-2 overflow-x-auto rounded-full border border-white/15 bg-zinc-950/92 px-2 py-1 text-zinc-100 shadow-[0_10px_30px_rgba(0,0,0,0.65)] backdrop-blur-md"
    style="font-family: system-ui, -apple-system, sans-serif"
  >
    <button
      type="button"
      aria-label="Предыдущий вариант"
      class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm font-semibold text-zinc-200 transition hover:bg-white/15"
      @click="step(-1)"
    >
      ←
    </button>

    <div class="flex shrink-0 items-center gap-2 px-1.5 whitespace-nowrap">
      <span class="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
        {{ currentIndex + 1 }}/{{ items.length }}
      </span>
      <span class="text-xs font-semibold text-white">{{ currentItem?.label }}</span>
    </div>

    <button
      type="button"
      aria-label="Следующий вариант"
      class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm font-semibold text-zinc-200 transition hover:bg-white/15"
      @click="step(1)"
    >
      →
    </button>

    <div v-if="$slots.extra" class="ml-1 flex shrink-0 items-center gap-1.5 border-l border-white/15 pl-2 whitespace-nowrap">
      <slot name="extra" />
    </div>
  </div>
</template>
