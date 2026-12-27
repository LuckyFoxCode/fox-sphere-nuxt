<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ExtViewerProfile } from '../../../shared/extension';
import { rankIconSrc } from '../api';
import { fill, formatNumber, LOCALE_SHORT, LOCALES, type ExtLocale, type ExtMessages } from '../i18n';
import ExtIcon, { type IconName } from './ExtIcon.vue';

const props = defineProps<{
  viewer: ExtViewerProfile | null;
  registered: boolean;
  isLinked: boolean;
  siteUrl: string;
  loading: boolean;
  locale: ExtLocale;
  t: ExtMessages;
}>();

const emit = defineEmits<{
  refresh: [];
  shareId: [];
  setLocale: [locale: ExtLocale];
}>();

const avatarFailed = ref(false);
watch(() => props.viewer?.avatar, () => {
  avatarFailed.value = false;
});

const safeAvatarUrl = computed(() => {
  const url = props.viewer?.avatar?.trim() ?? '';
  if (!url || avatarFailed.value) return null;
  return url.startsWith('https://') || url.startsWith('http://') ? url : null;
});

// Цветовые акценты шапки профиля из app/components/profile/ProfileCard.vue
const roleAccent = computed(() => {
  const v = props.viewer;
  if (!v) return { border: 'rgba(235, 204, 148, 0.32)', bg: 'linear-gradient(90deg, rgba(39, 39, 46, 0.9), rgba(16, 19, 28, 0.92))' };
  if (v.isBroadcaster) return { border: 'rgba(251, 113, 133, 0.68)', bg: 'linear-gradient(90deg, rgba(159, 18, 57, 0.65), rgba(16, 19, 28, 0.94))' };
  if (v.isMod) return { border: 'rgba(74, 222, 128, 0.62)', bg: 'linear-gradient(90deg, rgba(22, 101, 52, 0.65), rgba(16, 19, 28, 0.94))' };
  if (v.isVip) return { border: 'rgba(244, 114, 182, 0.62)', bg: 'linear-gradient(90deg, rgba(157, 23, 77, 0.62), rgba(16, 19, 28, 0.94))' };
  if (v.isSubscriber) return { border: 'rgba(192, 132, 252, 0.62)', bg: 'linear-gradient(90deg, rgba(107, 33, 168, 0.62), rgba(16, 19, 28, 0.94))' };
  return { border: 'rgba(235, 204, 148, 0.36)', bg: 'linear-gradient(90deg, rgba(36, 40, 54, 0.92), rgba(16, 19, 28, 0.94))' };
});

const roleBadges = computed(() => {
  const v = props.viewer;
  if (!v) return [];
  const out: { label: string; color: string }[] = [];
  if (v.isBroadcaster) out.push({ label: props.t.profile.roles.broadcaster, color: '#fda4af' });
  if (v.isMod) out.push({ label: props.t.profile.roles.mod, color: '#86efac' });
  if (v.isVip) out.push({ label: props.t.profile.roles.vip, color: '#f9a8d4' });
  if (v.isSubscriber) out.push({ label: props.t.profile.roles.sub, color: '#d8b4fe' });
  if (v.isFounder) out.push({ label: props.t.profile.roles.founder, color: '#f0cb88' });
  return out;
});

const xpCurrent = computed(() => {
  if (!props.viewer) return 0;
  return Math.max(0, props.viewer.xp - props.viewer.xpStart);
});

const xpNeeded = computed(() => {
  if (!props.viewer) return 1;
  return Math.max(1, props.viewer.xpNext - props.viewer.xpStart);
});

const xpPercent = computed(() =>
  Math.max(2, Math.min(100, Math.round((xpCurrent.value / xpNeeded.value) * 100))),
);

const statTiles = computed<{ icon: IconName; label: string; value: string; color: string }[]>(() => {
  const s = props.viewer?.stats;
  if (!s) return [];
  return [
    { icon: 'trophy', label: props.t.profile.towerBest, value: formatNumber(s.towerBest, props.locale), color: '#f0cb88' },
    { icon: 'swords', label: props.t.profile.duels, value: fill(props.t.profile.duelWinsLosses, { w: s.duelWins, l: s.duelLosses }), color: '#fdba74' },
    { icon: 'shield-user', label: props.t.profile.botDuels, value: fill(props.t.profile.botStreak, { w: s.botWins, s: s.botBestStreak }), color: '#7dd3fc' },
    { icon: 'boss', label: props.t.profile.bosses, value: fill(props.t.profile.bossWinsFights, { w: s.bossWins, f: s.bossFights }), color: '#fda4af' },
    { icon: 'spin', label: props.t.profile.spins, value: formatNumber(s.spinsCount, props.locale), color: '#d8b4fe' },
    { icon: 'flame', label: props.t.profile.streak, value: formatNumber(s.bestStreak, props.locale), color: '#6ee7b7' },
  ];
});

const rarityColor = (rarity: number): string => {
  if (rarity >= 5) return '#f472b6';
  if (rarity === 4) return '#f0cb88';
  if (rarity === 3) return '#c084fc';
  if (rarity === 2) return '#7dd3fc';
  return '#a3b3c6';
};

const safeSiteUrl = computed(() => {
  const base = props.siteUrl?.trim().replace(/\/+$/, '') ?? '';
  return base.startsWith('https://') || base.startsWith('http://') ? base : '';
});

const privacyUrl = computed(() => (safeSiteUrl.value ? `${safeSiteUrl.value}/privacy` : ''));
</script>

<template>
  <div class="profile-tab">
    <!-- Гость без Share ID -->
    <div v-if="!isLinked" class="state-card fox-glass-row">
      <ExtIcon name="profile" class="state-icon" />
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

    <!-- Полный профиль -->
    <template v-else>
      <section
        class="profile-hero fox-glass-row"
        :style="{ borderColor: roleAccent.border, background: roleAccent.bg }"
      >
        <div class="avatar-ring" :style="{ borderColor: roleAccent.border }">
          <img
            v-if="safeAvatarUrl"
            :src="safeAvatarUrl"
            :alt="viewer.username"
            class="avatar-img"
            referrerpolicy="no-referrer"
            @error="avatarFailed = true"
          />
          <ExtIcon v-else name="fox" class="avatar-fallback" />
        </div>

        <div class="identity">
          <div class="identity-top">
            <h2 class="username">{{ viewer.username }}</h2>
            <div class="coins-pill fox-mono">
              <ExtIcon name="coin" class="coin-icon" />
              {{ formatNumber(viewer.coins, locale) }}
            </div>
          </div>

          <div class="rank-row">
            <img
              :src="rankIconSrc(viewer.rank.iconTier)"
              :alt="viewer.rank.title"
              class="rank-medal"
              width="32"
              height="32"
            />
            <span class="rank-pill">
              <span
                class="rank-title"
                :style="{ backgroundImage: viewer.rank.gradient }"
              >
                {{ viewer.rank.title }}
              </span>
            </span>

            <span
              v-for="badge in roleBadges"
              :key="badge.label"
              class="fox-badge"
              :style="{ color: badge.color, borderColor: `${badge.color}66`, background: `${badge.color}18` }"
            >
              {{ badge.label }}
            </span>
          </div>

          <div class="lvl-row">
            <span class="lvl-label fox-mono">{{ fill(t.profile.level, { lvl: viewer.lvl }) }}</span>
            <span class="xp-label fox-mono">
              {{ fill(t.profile.xp, { xp: formatNumber(xpCurrent, locale), max: formatNumber(xpNeeded, locale) }) }}
            </span>
          </div>
          <div class="fox-xp-track">
            <div class="fox-xp-bar" :style="{ width: `${xpPercent}%` }" />
          </div>
        </div>
      </section>

      <!-- Статистика -->
      <section class="block">
        <h3 class="block-title">{{ t.profile.statsTitle }}</h3>
        <div class="stats-grid">
          <div v-for="tile in statTiles" :key="tile.label" class="stat-tile fox-glass-row">
            <ExtIcon :name="tile.icon" class="tile-icon" :style="{ color: tile.color }" />
            <div class="tile-body">
              <span class="tile-label">{{ tile.label }}</span>
              <strong class="tile-value fox-mono">{{ tile.value }}</strong>
            </div>
          </div>
        </div>
      </section>

      <!-- Ачивки -->
      <section class="block">
        <div class="block-head">
          <h3 class="block-title">{{ t.profile.achievementsTitle }}</h3>
          <span class="fox-badge fox-badge--brass fox-mono">
            {{ viewer.achievements.earnedCount }} / {{ viewer.achievements.totalCount }}
          </span>
        </div>

        <p v-if="!viewer.achievements.top.length" class="muted-note">
          {{ t.profile.achievementsEmpty }}
        </p>
        <div v-else class="ach-grid">
          <div
            v-for="ach in viewer.achievements.top"
            :key="ach.category"
            class="ach-badge fox-glass-row"
            :style="{ borderColor: `${rarityColor(ach.rarity)}55` }"
          >
            <span class="ach-dot" :style="{ backgroundColor: rarityColor(ach.rarity) }" />
            <span class="ach-title">{{ ach.title }}</span>
            <span class="ach-lvl fox-mono" :style="{ color: rarityColor(ach.rarity) }">Lv {{ ach.level }}</span>
          </div>
        </div>
      </section>
    </template>

    <!-- Подвал: подсказка о роли и внешние ссылки (язык дублируется только на узких экранах, когда скрыт в шапке) -->
    <footer class="profile-footer">
      <div class="locale-switcher footer-locale-mobile" role="group" :aria-label="t.profile.language">
        <button
          v-for="code in LOCALES"
          :key="code"
          type="button"
          class="locale-btn"
          :class="{ 'is-active': locale === code }"
          @click="emit('setLocale', code)"
        >
          {{ LOCALE_SHORT[code] }}
        </button>
      </div>

      <p v-if="isLinked && registered && viewer" class="role-hint">
        {{ t.profile.roleFreshHint }}
      </p>

      <div class="footer-links">
        <a
          v-if="safeSiteUrl"
          :href="safeSiteUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="fox-btn fox-btn--ghost fox-btn--sm footer-link"
        >
          {{ t.profile.openSite }}
          <ExtIcon name="external" class="btn-icon" />
        </a>
        <a
          v-if="privacyUrl"
          :href="privacyUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="fox-btn fox-btn--ghost fox-btn--sm footer-link"
        >
          {{ t.profile.privacy }}
          <ExtIcon name="external" class="btn-icon" />
        </a>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.profile-tab {
  display: flex;
  flex-direction: column;
  gap: 16px;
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

.profile-hero {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px 16px;
  border-radius: 14px;
}

.avatar-ring {
  width: 68px;
  height: 68px;
  border-radius: 999px;
  border: 2px solid var(--glass-border);
  background: rgba(10, 12, 18, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-fallback {
  width: 30px;
  height: 30px;
  color: var(--glass-brass-soft);
}

.identity {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.identity-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.username {
  margin: 0;
  font-size: var(--fs-profile);
  font-weight: 700;
  color: var(--glass-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.coins-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(235, 204, 148, 0.42);
  background: rgba(230, 181, 102, 0.14);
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

.rank-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}

.rank-medal {
  width: 32px;
  height: 32px;
  object-fit: contain;
  flex-shrink: 0;
  filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.55));
}

.rank-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(9, 11, 16, 0.72);
}

.rank-title {
  font-size: var(--fs-sm);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}

.lvl-row {
  display: flex;
  justify-content: space-between;
  font-size: var(--fs-sm);
  gap: 10px;
}

.lvl-label {
  font-weight: 700;
  color: var(--glass-brass-text);
}

.xp-label {
  color: var(--glass-muted);
}

.block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.block-title {
  margin: 0;
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--glass-brass-text);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.stat-tile {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 11px 13px;
  border-radius: 11px;
}

.tile-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.tile-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.tile-label {
  font-size: var(--fs-xs);
  color: var(--glass-subtle);
}

.tile-value {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--glass-ink);
  white-space: nowrap;
}

.ach-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ach-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border-radius: 999px;
  font-size: var(--fs-sm);
}

.ach-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.ach-title {
  font-weight: 600;
  color: var(--glass-ink);
}

.ach-lvl {
  font-weight: 700;
  font-size: var(--fs-xs);
}

.muted-note,
.role-hint {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--glass-muted);
  line-height: 1.45;
}

.profile-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding-top: 12px;
  border-top: 1px solid var(--glass-divider);
}

.role-hint {
  flex: 1 1 260px;
}

.locale-switcher {
  display: inline-flex;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(8, 10, 16, 0.55);
  overflow: hidden;
}

.footer-locale-mobile {
  display: none;
}

.locale-btn {
  border: 0;
  background: transparent;
  color: var(--glass-muted);
  padding: 6px 10px;
  font-size: var(--fs-xs);
  font-weight: 700;
  cursor: pointer;
}

.locale-btn.is-active {
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
}

.footer-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
}

.footer-link {
  text-decoration: none;
}

.btn-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

@media (max-width: 560px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .footer-locale-mobile {
    display: inline-flex;
  }
}
</style>
