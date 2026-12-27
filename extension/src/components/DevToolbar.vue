<script setup lang="ts">
export type DevMockMode = 'guest' | 'viewer' | 'newbie' | 'live';
export type DevViewport = 'auto' | 'normal' | 'theatre';

defineProps<{
  mockMode: DevMockMode;
  devViewport: DevViewport;
}>();

const emit = defineEmits<{
  setMode: [mode: DevMockMode];
  setViewport: [viewport: DevViewport];
}>();
</script>

<template>
  <aside class="dev-bar fox-glass-pill" aria-label="Dev controls">
    <span class="dev-tag">DEV</span>
    <button
      v-for="m in (['guest', 'viewer', 'newbie', 'live'] as const)"
      :key="m"
      type="button"
      class="dev-btn"
      :class="{ 'is-active': mockMode === m, 'is-live': m === 'live' }"
      @click="emit('setMode', m)"
    >
      {{ m }}
    </button>
    <span class="dev-sep">|</span>
    <button
      v-for="vp in (['auto', 'normal', 'theatre'] as const)"
      :key="vp"
      type="button"
      class="dev-btn"
      :class="{ 'is-active': devViewport === vp }"
      @click="emit('setViewport', vp)"
    >
      {{ vp }}
    </button>
  </aside>
</template>

<style scoped>
.dev-bar {
  position: fixed;
  left: 12px;
  bottom: 12px;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 8px;
  border-radius: 999px;
  font-size: 10px;
  z-index: 20;
}

.dev-tag {
  font-weight: 700;
  color: var(--glass-brass);
  padding: 0 4px;
  letter-spacing: 0.06em;
}

.dev-btn {
  border: 1px solid transparent;
  background: transparent;
  color: var(--glass-muted);
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.dev-btn.is-active {
  border-color: rgba(235, 204, 148, 0.45);
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
}

.dev-btn.is-live.is-active {
  border-color: var(--glass-teal-border);
  background: var(--glass-teal-soft);
  color: #99f6e4;
}

.dev-sep {
  color: rgba(255, 255, 255, 0.2);
}
</style>
