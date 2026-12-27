<script setup lang="ts">
import type { TabId } from '../composables/useExtension';
import { formatNumber, LOCALE_SHORT, LOCALES, type ExtLocale, type ExtMessages } from '../i18n';
import ExtIcon from './ExtIcon.vue';

defineProps<{
  activeTab: TabId;
  coins: number | null;
  heroCount: number;
  achievementEarned: number;
  achievementTotal: number;
  loading: boolean;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  'update:activeTab': [tab: TabId];
  setLocale: [locale: ExtLocale];
  refresh: [];
  close: [];
}>();
</script>

<template>
  <header class="ext-header">
    <div class="brand">
      <span class="brand-mark">
        <ExtIcon name="fox" class="brand-icon" />
      </span>
      <span class="brand-title">{{ t.brand }}</span>
    </div>

    <div class="header-right">
      <div v-if="coins !== null" class="header-coins fox-mono">
        <ExtIcon name="coin" class="coin-icon" />
        {{ formatNumber(coins, locale) }}
      </div>

      <div class="header-locales" role="group" :aria-label="t.profile.language">
        <button
          v-for="code in LOCALES"
          :key="code"
          type="button"
          class="locale-chip"
          :class="{ 'is-active': locale === code }"
          @click="emit('setLocale', code)"
        >
          {{ LOCALE_SHORT[code] }}
        </button>
      </div>

      <button
        type="button"
        class="icon-btn"
        :title="t.refresh"
        :aria-label="t.refresh"
        :disabled="loading"
        @click="emit('refresh')"
      >
        <ExtIcon name="refresh" class="ctrl-icon" :class="{ 'fox-spin': loading }" />
      </button>

      <button
        type="button"
        class="icon-btn"
        :title="t.closeOverlay"
        :aria-label="t.closeOverlay"
        @click="emit('close')"
      >
        <ExtIcon name="close" class="ctrl-icon" />
      </button>
    </div>
  </header>

  <!-- Навигация по 4 вкладкам -->
  <nav class="ext-tabs" role="tablist">
    <button
      type="button"
      role="tab"
      class="tab-btn"
      :class="{ 'is-active': activeTab === 'shop' }"
      :aria-selected="activeTab === 'shop'"
      @click="emit('update:activeTab', 'shop')"
    >
      <ExtIcon name="shop" class="tab-icon" />
      {{ t.tabs.shop }}
    </button>
    <button
      type="button"
      role="tab"
      class="tab-btn"
      :class="{ 'is-active': activeTab === 'heroes' }"
      :aria-selected="activeTab === 'heroes'"
      @click="emit('update:activeTab', 'heroes')"
    >
      <ExtIcon name="heroes" class="tab-icon" />
      {{ t.tabs.heroes }}
      <span v-if="heroCount > 0" class="tab-count fox-mono">{{ heroCount }}</span>
    </button>
    <button
      type="button"
      role="tab"
      class="tab-btn"
      :class="{ 'is-active': activeTab === 'profile' }"
      :aria-selected="activeTab === 'profile'"
      @click="emit('update:activeTab', 'profile')"
    >
      <ExtIcon name="profile" class="tab-icon" />
      {{ t.tabs.profile }}
    </button>
    <button
      type="button"
      role="tab"
      class="tab-btn"
      :class="{ 'is-active': activeTab === 'achievements' }"
      :aria-selected="activeTab === 'achievements'"
      @click="emit('update:activeTab', 'achievements')"
    >
      <ExtIcon name="award" class="tab-icon" />
      {{ t.tabs.achievements }}
      <span v-if="achievementTotal > 0" class="tab-count fox-mono">{{ achievementEarned }}/{{ achievementTotal }}</span>
    </button>
  </nav>
</template>

<style scoped>
.ext-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px 12px;
  border-bottom: 1px solid var(--glass-divider);
  flex-shrink: 0;
  position: relative;
  z-index: 4;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.brand-mark {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  border: 1px solid rgba(235, 204, 148, 0.34);
  background: rgba(230, 181, 102, 0.12);
  color: var(--glass-brass-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-icon {
  width: 19px;
  height: 19px;
}

.brand-title {
  font-size: var(--fs-title);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--glass-ink);
  white-space: nowrap;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.header-coins {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgba(235, 204, 148, 0.36);
  background: rgba(230, 181, 102, 0.12);
  color: var(--glass-brass-text);
  font-size: var(--fs-base);
  font-weight: 700;
  line-height: 1;
}

.coin-icon {
  width: 15px;
  height: 15px;
  color: var(--glass-brass);
}

.header-locales {
  display: inline-flex;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(8, 10, 16, 0.5);
  overflow: hidden;
}

.locale-chip {
  border: 0;
  background: transparent;
  color: var(--glass-muted);
  padding: 5px 8px;
  font-size: var(--fs-xs);
  font-weight: 700;
  cursor: pointer;
}

.locale-chip.is-active {
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
}

.icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: var(--glass-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms, border-color 140ms, color 140ms;
}

.icon-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(235, 204, 148, 0.36);
  color: var(--glass-ink);
}

.icon-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ctrl-icon {
  width: 15px;
  height: 15px;
}

.ext-tabs {
  display: flex;
  gap: 8px;
  padding: 10px 18px;
  border-bottom: 1px solid var(--glass-divider);
  flex-shrink: 0;
  position: relative;
  z-index: 4;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--glass-muted);
  font-size: var(--fs-base);
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms, border-color 140ms, color 140ms;
}

.tab-btn:hover {
  color: var(--glass-ink);
  background: rgba(255, 255, 255, 0.05);
}

.tab-btn.is-active {
  border-color: rgba(235, 204, 148, 0.44);
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
}

.tab-icon {
  width: 15px;
  height: 15px;
}

.tab-count {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.11);
  font-size: var(--fs-xs);
  font-weight: 700;
  line-height: 17px;
  color: var(--glass-ink);
}

@media (max-width: 560px) {
  .header-locales {
    display: none;
  }

  .brand-title {
    font-size: 13px;
  }

  .tab-btn {
    padding: 6px 10px;
    font-size: 12px;
  }
}
</style>
