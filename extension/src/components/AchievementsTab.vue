<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ExtAchievementItem, ExtViewerProfile } from '../../../shared/extension';
import AchievementArtDefs from '../achievements/AchievementArtDefs.vue';
import AchievementBadge from '../achievements/AchievementBadge.vue';
import {
  ACHIEVEMENT_GROUPS,
  achievementAccent,
  achievementRarityLabel,
  type AchievementGroupId,
} from '../achievements/groups';
import { fill, formatNumber, type ExtLocale, type ExtMessages } from '../i18n';
import ExtIcon from './ExtIcon.vue';

const props = defineProps<{
  viewer: ExtViewerProfile | null;
  registered: boolean;
  isLinked: boolean;
  loading: boolean;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  refresh: [];
  shareId: [];
}>();

const hoveredId = ref<string | null>(null);
const selectedId = ref<string | null>(null);

interface OrderedAchievement {
  item: ExtAchievementItem;
  groupId: AchievementGroupId;
  groupLabel: string;
}

const orderedItems = computed<OrderedAchievement[]>(() => {
  const byId = new Map<string, ExtAchievementItem>();
  for (const item of props.viewer?.achievements.items ?? []) {
    byId.set(item.id, item);
  }
  const out: OrderedAchievement[] = [];
  for (const group of ACHIEVEMENT_GROUPS) {
    const groupLabel = props.t.achievements.groups[group.id];
    for (const id of group.ids) {
      const item = byId.get(id);
      if (item) out.push({ item, groupId: group.id, groupLabel });
    }
  }
  return out;
});

// По умолчанию подсвечиваем самую редкую открытую ачивку (витрина без пустого состояния и прыжков)
const defaultItem = computed<OrderedAchievement | null>(() => {
  const list = orderedItems.value;
  if (!list.length) return null;
  const earned = list.filter((entry) => entry.item.level > 0);
  if (earned.length) {
    return [...earned].sort((a, b) => b.item.rarity - a.item.rarity || b.item.level - a.item.level)[0]!;
  }
  return list[0]!;
});

const activeEntry = computed<OrderedAchievement | null>(() => {
  const targetId = hoveredId.value ?? selectedId.value;
  if (targetId) {
    const match = orderedItems.value.find((entry) => entry.item.id === targetId);
    if (match) return match;
  }
  return defaultItem.value;
});

const selectItem = (id: string) => {
  selectedId.value = selectedId.value === id ? null : id;
};

const onGridPointerLeave = () => {
  hoveredId.value = null;
};

const progressRatio = (item: ExtAchievementItem): number => {
  if (item.next === null) return 100;
  if (item.next <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((item.value / item.next) * 100)));
};

const barStyle = (item: ExtAchievementItem): Record<string, string> => {
  const pct = progressRatio(item);
  const accent = achievementAccent(item.rarity);
  if (item.level === 0) {
    if (item.value <= 0) return { width: '0%' };
    return {
      width: `${Math.max(8, pct)}%`,
      background: 'rgba(235, 204, 148, 0.72)',
    };
  }
  if (item.next === null) {
    return {
      width: '100%',
      background:
        item.rarity >= 5
          ? 'linear-gradient(90deg, #ff5f98, #ffb52e, #6ff0c8, #6aa8ff, #c47bff)'
          : `linear-gradient(90deg, ${accent}cc, ${accent})`,
      boxShadow: `0 0 8px ${accent}88`,
    };
  }
  return {
    width: `${Math.max(10, pct)}%`,
    background: accent,
    boxShadow: `0 0 6px ${accent}66`,
  };
};

const tileStyle = (item: ExtAchievementItem): Record<string, string> => {
  if (item.level === 0) return {};
  const accent = achievementAccent(item.rarity);
  return {
    '--tile-accent': accent,
    borderColor: `${accent}4d`,
  };
};

const detailStatus = (item: ExtAchievementItem): string => {
  if (item.level === 0) return props.t.achievements.notEarned;
  return fill(props.t.achievements.level, {
    n: item.level,
    m: item.maxLevel,
    rarity: achievementRarityLabel(item.rarity),
  });
};

const detailProgressText = (item: ExtAchievementItem): string => {
  if (item.next === null) {
    if (item.squad) return props.t.achievements.squadDone;
    return fill(props.t.achievements.allDone, {
      value: formatNumber(item.value, props.locale),
      unit: item.unit,
    });
  }
  if (item.nextReq) {
    return fill(props.t.achievements.next, {
      label: fill(props.t.achievements.squadTier, {
        heroes: item.nextReq.heroes,
        floor: item.nextReq.floor,
      }),
    });
  }
  return fill(props.t.achievements.progress, {
    value: formatNumber(item.value, props.locale),
    next: formatNumber(item.next, props.locale),
    unit: item.unit,
  });
};

const tileAriaLabel = (entry: OrderedAchievement): string =>
  `${entry.item.title} (${entry.groupLabel}) — ${detailStatus(entry.item)} (${detailProgressText(entry.item)})`;
</script>

<template>
  <div class="ach-tab">
    <AchievementArtDefs />

    <!-- Гость без Share ID -->
    <div v-if="!isLinked" class="state-card fox-glass-row">
      <ExtIcon name="award" class="state-icon" />
      <strong>{{ t.shareBanner.title }}</strong>
      <p>{{ t.shareBanner.body }}</p>
      <button type="button" class="fox-btn fox-btn--brass" @click="emit('shareId')">
        {{ t.shareBanner.cta }}
      </button>
    </div>

    <!-- Зритель ещё не писал в чат -->
    <div v-else-if="!registered || !viewer" class="state-card fox-glass-row">
      <ExtIcon name="fox" class="state-icon" />
      <strong>{{ t.notRegistered.title }}</strong>
      <p>{{ t.notRegistered.body }}</p>
      <button type="button" class="fox-btn fox-btn--brass" :disabled="loading" @click="emit('refresh')">
        <ExtIcon name="refresh" class="btn-icon" :class="{ 'fox-spin': loading }" />
        {{ t.notRegistered.retry }}
      </button>
    </div>

    <!-- Бэкенд не вернул список -->
    <div v-else-if="!orderedItems.length" class="state-card fox-glass-row">
      <ExtIcon name="award" class="state-icon" />
      <strong>{{ t.achievements.emptyTitle }}</strong>
      <p>{{ t.achievements.emptyBody }}</p>
      <button type="button" class="fox-btn fox-btn--brass" :disabled="loading" @click="emit('refresh')">
        <ExtIcon name="refresh" class="btn-icon" :class="{ 'fox-spin': loading }" />
        {{ t.refresh }}
      </button>
    </div>

    <template v-else>
      <!-- Все 24 ачивки на одном экране (сетка 8×3 квадратных ячеек) -->
      <div class="badge-grid" role="list" @pointerleave="onGridPointerLeave">
        <button
          v-for="entry in orderedItems"
          :key="entry.item.id"
          type="button"
          role="listitem"
          class="badge-tile fox-glass-row"
          :class="{
            'is-earned': entry.item.level > 0,
            'is-locked': entry.item.level === 0,
            'is-selected': selectedId === entry.item.id,
            'is-active': activeEntry?.item.id === entry.item.id,
          }"
          :style="tileStyle(entry.item)"
          :aria-label="tileAriaLabel(entry)"
          :aria-pressed="selectedId === entry.item.id"
          @pointerenter="hoveredId = entry.item.id"
          @focus="hoveredId = entry.item.id"
          @blur="hoveredId = hoveredId === entry.item.id ? null : hoveredId"
          @click="selectItem(entry.item.id)"
        >
          <span v-if="entry.item.level > 0" class="tile-aura" aria-hidden="true" />
          <span class="tile-emblem">
            <AchievementBadge
              :category="entry.item.id"
              :rarity="entry.item.rarity"
              :art-key="entry.item.artKey"
              :alt="entry.item.title"
            />
          </span>
          <span class="tile-progress" aria-hidden="true">
            <span class="tile-progress-fill" :style="barStyle(entry.item)" />
          </span>
        </button>
      </div>

      <!-- Фиксированная по высоте нижняя полоса деталей (не прыгает и не мигает между плитками) -->
      <section v-if="activeEntry" class="detail-strip fox-glass-row" aria-live="polite">
        <div class="detail-emblem" :class="{ 'is-locked': activeEntry.item.level === 0 }">
          <AchievementBadge
            :category="activeEntry.item.id"
            :rarity="activeEntry.item.rarity"
            :art-key="activeEntry.item.artKey"
            :alt="activeEntry.item.title"
          />
        </div>

        <div class="detail-body">
          <div class="detail-top">
            <span class="detail-title">{{ activeEntry.item.title }}</span>
            <span class="detail-group">{{ activeEntry.groupLabel }}</span>
            <span
              class="detail-status"
              :class="{ 'is-locked': activeEntry.item.level === 0 }"
              :style="activeEntry.item.level > 0 ? { color: achievementAccent(activeEntry.item.rarity) } : undefined"
            >
              {{ detailStatus(activeEntry.item) }}
            </span>

            <span class="rarity-pips" aria-hidden="true">
              <i
                v-for="pip in 5"
                :key="pip"
                class="rarity-pip"
                :style="
                  activeEntry.item.level > 0 && pip <= activeEntry.item.rarity
                    ? {
                        background: achievementAccent(activeEntry.item.rarity),
                        boxShadow: `0 0 6px ${achievementAccent(activeEntry.item.rarity)}aa`,
                      }
                    : undefined
                "
              />
            </span>
          </div>

          <div class="detail-bottom">
            <div class="detail-track">
              <div class="detail-fill" :style="barStyle(activeEntry.item)" />
            </div>
            <span class="detail-counter fox-mono">{{ detailProgressText(activeEntry.item) }}</span>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.ach-tab {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.state-card {
  padding: 28px 20px;
  border-radius: 13px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
}

.state-card strong {
  font-size: var(--fs-title);
  color: var(--glass-ink);
}

.state-card p {
  margin: 0;
  max-width: 400px;
  font-size: var(--fs-base);
  color: var(--glass-muted);
  line-height: 1.48;
}

.state-icon {
  width: 34px;
  height: 34px;
  color: var(--glass-brass-soft);
}

/* Витрина 8×3: все 24 ачивки разом квадратными плитками без пустот и прыжков */
.badge-grid {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 10px;
}

.badge-tile {
  position: relative;
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12% 12% 14%;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  appearance: none;
  transition:
    border-color 140ms var(--glass-ease-out),
    box-shadow 140ms var(--glass-ease-out);
}

.badge-tile.is-earned {
  background:
    radial-gradient(circle at 50% 44%, color-mix(in oklab, var(--tile-accent, #e6b566) 20%, transparent), transparent 72%),
    var(--glass-row-bg);
}

.badge-tile.is-locked {
  background: linear-gradient(180deg, rgba(16, 18, 26, 0.78) 0%, rgba(10, 12, 18, 0.84) 100%);
  border-color: rgba(255, 255, 255, 0.08);
}

.badge-tile:hover,
.badge-tile:focus-visible,
.badge-tile.is-active {
  border-color: rgba(235, 204, 148, 0.62);
}

.badge-tile.is-earned:hover,
.badge-tile.is-earned:focus-visible,
.badge-tile.is-earned.is-active {
  border-color: var(--tile-accent, rgba(235, 204, 148, 0.72));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 8px 18px rgba(0, 0, 0, 0.45),
    0 0 14px color-mix(in oklab, var(--tile-accent, #e6b566) 34%, transparent);
}

.badge-tile.is-selected {
  box-shadow:
    inset 0 0 0 1px rgba(247, 227, 189, 0.65),
    0 6px 16px rgba(0, 0, 0, 0.42);
}

.tile-aura {
  position: absolute;
  inset: -10%;
  pointer-events: none;
  background: radial-gradient(circle at 50% 46%, color-mix(in oklab, var(--tile-accent, #e6b566) 28%, transparent), transparent 62%);
  opacity: 0.68;
  transition: opacity 140ms var(--glass-ease-out);
}

.badge-tile:hover .tile-aura,
.badge-tile.is-active .tile-aura {
  opacity: 1;
}

.tile-emblem {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 160ms var(--glass-ease-out),
    opacity 140ms var(--glass-ease-out),
    filter 140ms var(--glass-ease-out);
}

.badge-tile.is-locked .tile-emblem {
  opacity: 0.34;
  filter: grayscale(1);
}

.badge-tile.is-locked:hover .tile-emblem,
.badge-tile.is-locked.is-active .tile-emblem {
  opacity: 0.6;
  filter: grayscale(0.45);
}

.badge-tile:hover .tile-emblem,
.badge-tile.is-active .tile-emblem {
  transform: scale(1.06);
}

/* Нитевидная полоска прогресса по нижнему краю плитки */
.tile-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2.5px;
  background: rgba(255, 255, 255, 0.06);
  z-index: 2;
}

.tile-progress-fill {
  display: block;
  height: 100%;
}

/* Строго фиксированная высота нижней полосы: 0 прыжков при наведении */
.detail-strip {
  flex: 0 0 68px;
  height: 68px;
  overflow: hidden;
  padding: 0 16px;
  border-radius: 12px;
  border-color: rgba(235, 204, 148, 0.26);
  display: flex;
  align-items: center;
  gap: 14px;
}

.detail-emblem {
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-emblem.is-locked {
  opacity: 0.42;
  filter: grayscale(1);
}

.detail-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.detail-top {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  height: 20px;
}

.detail-title {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--glass-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.detail-group {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--glass-subtle);
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  white-space: nowrap;
  flex-shrink: 0;
}

.detail-status {
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--glass-brass-text);
  white-space: nowrap;
  flex-shrink: 0;
}

.detail-status.is-locked {
  color: var(--glass-subtle);
}

.rarity-pips {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.rarity-pip {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
}

.detail-bottom {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  height: 18px;
}

.detail-track {
  flex: 1;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
  min-width: 80px;
}

.detail-fill {
  height: 100%;
  border-radius: 999px;
}

.detail-counter {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--glass-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 55%;
}

/* Компактный режим для обычного плеера 900×506 (панель ~612 px) */
@container ext-panel (max-width: 660px) {
  .ach-tab {
    gap: 9px;
  }

  .badge-grid {
    gap: 7px;
  }

  .badge-tile {
    border-radius: 10px;
    padding: 10% 10% 13%;
  }

  .detail-strip {
    flex-basis: 60px;
    height: 60px;
    padding: 0 12px;
    gap: 10px;
  }

  .detail-emblem {
    width: 40px;
    height: 40px;
  }

  .detail-group {
    display: none;
  }
}

@media (max-width: 560px) {
  .badge-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }

  .rarity-pips {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .badge-tile,
  .tile-emblem {
    transition: opacity 1ms !important;
  }

  .badge-tile:hover .tile-emblem,
  .badge-tile.is-active .tile-emblem {
    transform: none !important;
  }
}
</style>
