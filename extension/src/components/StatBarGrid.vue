<script setup lang="ts">
import { computed } from 'vue';
import type { HeroStats } from '../../../shared/heroes';
import ExtIcon, { type IconName } from './ExtIcon.vue';

const props = defineProps<{
  stats: HeroStats;
  maxStats: HeroStats;
}>();

const BAR_CELLS = 8;

const STAT_META: readonly {
  key: keyof HeroStats;
  label: string;
  icon: IconName;
  color: string;
}[] = [
  { key: 'health', label: 'HP', icon: 'hp', color: '#fda4af' },
  { key: 'attack', label: 'ATK', icon: 'atk', color: '#fdba74' },
  { key: 'defense', label: 'DEF', icon: 'def', color: '#7dd3fc' },
  { key: 'speed', label: 'SPD', icon: 'spd', color: '#6ee7b7' },
];

const rows = computed(() =>
  STAT_META.map((item) => {
    const raw = props.stats[item.key];
    const max = props.maxStats[item.key];
    const share = max > 0 ? Math.min(1, raw / max) : 0;
    return {
      ...item,
      value: Math.round(raw * 10) / 10,
      filled: Math.max(1, Math.round(share * BAR_CELLS)),
    };
  }),
);
</script>

<template>
  <div class="stat-grid">
    <div v-for="row in rows" :key="row.key" class="stat-row">
      <ExtIcon :name="row.icon" class="stat-icon" :style="{ color: row.color }" />
      <span class="stat-label">{{ row.label }}</span>
      <span class="stat-val fox-mono">{{ row.value }}</span>
      <span class="stat-cells" aria-hidden="true">
        <span
          v-for="cell in BAR_CELLS"
          :key="cell"
          class="stat-cell"
          :style="cell <= row.filled ? { backgroundColor: row.color } : undefined"
        />
      </span>
    </div>
  </div>
</template>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px 10px;
  width: 100%;
}

.stat-row {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.stat-icon {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}

.stat-label {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--glass-subtle);
  flex-shrink: 0;
}

.stat-val {
  font-size: 11px;
  font-weight: 700;
  color: var(--glass-ink);
  min-width: 24px;
  text-align: right;
  flex-shrink: 0;
}

.stat-cells {
  display: flex;
  align-items: center;
  gap: 1.5px;
  flex: 1;
  min-width: 22px;
  height: 4px;
}

.stat-cell {
  flex: 1;
  height: 100%;
  border-radius: 1px;
  background: rgba(255, 255, 255, 0.1);
}
</style>
