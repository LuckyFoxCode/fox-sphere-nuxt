<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { ExtCatalogResponse, ExtErrorResponse, ExtMeResponse } from '../../shared/extension';
import { fetchCatalog, fetchMe, getApiBase, postUseHero, type ApiLogEntry } from './api';
import { requestTwitchIdShare, subscribeTwitchAuth, type TwitchAuthState } from './twitch';

const open = ref(false);
const apiBase = getApiBase();

const auth = ref<TwitchAuthState>({
  source: 'waiting',
  token: null,
  channelId: null,
  authUserId: null,
  status: {
    userId: null,
    opaqueUserId: null,
    role: null,
    isBroadcaster: false,
    isLinked: false,
    expiresAt: null,
  },
});

const catalog = ref<ExtCatalogResponse | null>(null);
const me = ref<ExtMeResponse | null>(null);
const lastError = ref<ExtErrorResponse | null>(null);
const lastActionMsg = ref<string | null>(null);
const busy = ref(false);
const logs = ref<ApiLogEntry[]>([]);

const pushLog = (entry: ApiLogEntry) => {
  logs.value = [entry, ...logs.value].slice(0, 8);
};

const sourceLabel = computed(() => {
  if (auth.value.source === 'twitch') return 'Twitch Helper (authorized)';
  if (auth.value.source === 'waiting') return 'Twitch Helper (waiting for JWT…)';
  return 'Standalone browser (no Twitch Helper)';
});

const linkedLabel = computed(() => {
  if (!auth.value.token) return 'No JWT';
  if (auth.value.status.isLinked) return 'Linked (ID shared)';
  return 'Opaque only (guest)';
});

const loadCatalog = async () => {
  busy.value = true;
  lastError.value = null;
  const res = await fetchCatalog(auth.value.token, pushLog);
  busy.value = false;
  if (res.ok) catalog.value = res.data;
  else lastError.value = res.error;
};

const loadMe = async () => {
  busy.value = true;
  lastError.value = null;
  const res = await fetchMe(auth.value.token, pushLog);
  busy.value = false;
  if (res.ok) me.value = res.data;
  else lastError.value = res.error;
};

const equipHero = async (heroId: string) => {
  busy.value = true;
  lastError.value = null;
  lastActionMsg.value = null;
  const res = await postUseHero(auth.value.token, heroId, pushLog);
  busy.value = false;
  if (res.ok) {
    lastActionMsg.value = `Equipped ${res.data.heroId} (skin: ${res.data.skin})`;
    await loadMe();
  } else {
    lastError.value = res.error;
  }
};

const onShareId = () => {
  lastError.value = null;
  const ok = requestTwitchIdShare();
  if (!ok) {
    lastError.value = {
      code: 'UNCONFIGURED',
      message: 'Twitch.ext.actions.requestIdShare() is unavailable outside Twitch.',
    };
  }
};

const toggle = async () => {
  open.value = !open.value;
  if (open.value && !catalog.value) {
    await loadCatalog();
  }
};

onMounted(() => {
  subscribeTwitchAuth((state) => {
    auth.value = state;
  });
});
</script>

<template>
  <div class="ext-root">
    <button class="ext-fab" type="button" @click="toggle">
      {{ open ? '✕' : '🦊' }} Fox Sphere
    </button>

    <section v-if="open" class="ext-panel" aria-label="Fox Sphere smoke test">
      <header class="ext-header">
        <strong>Fox Sphere · Smoke Test (Slice 2)</strong>
        <button class="ext-close" type="button" @click="open = false">✕</button>
      </header>

      <div class="ext-block">
        <div class="ext-row"><span>Source</span><b>{{ sourceLabel }}</b></div>
        <div class="ext-row"><span>ID status</span><b>{{ linkedLabel }}</b></div>
        <div class="ext-row"><span>Role</span><b>{{ auth.status.role ?? '—' }}</b></div>
        <div class="ext-row"><span>API</span><code class="ext-code">{{ apiBase || '(unset)' }}</code></div>
      </div>

      <div class="ext-actions">
        <button type="button" :disabled="busy" @click="loadCatalog">Load catalog</button>
        <button type="button" @click="onShareId">Share ID</button>
        <button type="button" :disabled="busy" @click="loadMe">Load /me</button>
      </div>

      <div v-if="lastError" class="ext-alert ext-alert--err">
        <b>{{ lastError.code }}:</b> {{ lastError.message }}
      </div>
      <div v-if="lastActionMsg" class="ext-alert ext-alert--ok">
        {{ lastActionMsg }}
      </div>

      <div v-if="catalog" class="ext-block">
        <div class="ext-title">Catalog ({{ catalog.heroes.length }} heroes)</div>
        <div class="ext-muted">
          {{ catalog.heroes.slice(0, 6).map((h) => h.name).join(', ') }}<span v-if="catalog.heroes.length > 6">…</span>
        </div>
      </div>

      <div v-if="me" class="ext-block">
        <div class="ext-title">Profile</div>
        <div v-if="!me.registered || !me.viewer" class="ext-muted">
          Not registered yet — write a message in chat first.
        </div>
        <template v-else>
          <div class="ext-row"><span>User</span><b>{{ me.viewer.username }}</b></div>
          <div class="ext-row"><span>Coins</span><b>{{ me.viewer.coins }}</b></div>
          <div class="ext-row"><span>Active hero</span><b>{{ me.viewer.activeHeroId }}</b></div>
          <div class="ext-heroes">
            <button
              v-for="hero in me.viewer.heroes.filter((h) => h.accessible)"
              :key="hero.heroId"
              type="button"
              class="ext-hero-btn"
              :class="{ 'is-active': hero.isActive }"
              :disabled="busy || hero.isActive"
              @click="equipHero(hero.heroId)"
            >
              {{ hero.name }} (Lv {{ hero.level }})
            </button>
          </div>
        </template>
      </div>

      <div v-if="logs.length" class="ext-block">
        <div class="ext-title">Requests</div>
        <ul class="ext-logs">
          <li v-for="entry in logs" :key="entry.id">
            <span class="ext-log-status" :class="{ 'is-err': entry.status === 'ERR' || entry.status >= 400 }">
              {{ entry.status }}
            </span>
            <code>{{ entry.method }} {{ entry.path }}</code>
            <span class="ext-muted">{{ entry.durationMs }}ms · {{ entry.note }}</span>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ext-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  font-size: 13px;
}

.ext-fab {
  position: fixed;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: auto;
  border: 1px solid rgba(255, 190, 110, 0.45);
  background: rgba(18, 18, 28, 0.86);
  color: #fff;
  border-radius: 999px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  backdrop-filter: blur(12px);
}

.ext-panel {
  position: fixed;
  right: 16px;
  top: 16px;
  bottom: 64px;
  width: min(380px, calc(100vw - 32px));
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  overflow-y: auto;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(16, 17, 26, 0.9);
  backdrop-filter: blur(16px);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
}

.ext-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ext-close {
  border: 0;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border-radius: 8px;
  padding: 4px 8px;
  cursor: pointer;
}

.ext-block {
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.04);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ext-title {
  font-weight: 600;
  color: #ffbe6e;
}

.ext-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.ext-row span {
  color: rgba(244, 244, 248, 0.7);
}

.ext-code {
  font-size: 11px;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ext-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ext-actions button,
.ext-hero-btn {
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  border-radius: 10px;
  padding: 6px 10px;
  font-size: 12px;
  cursor: pointer;
}

.ext-actions button:disabled,
.ext-hero-btn:disabled {
  opacity: 0.55;
  cursor: default;
}

.ext-heroes {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.ext-hero-btn.is-active {
  border-color: rgba(255, 190, 110, 0.75);
  background: rgba(255, 150, 60, 0.22);
}

.ext-alert {
  border-radius: 10px;
  padding: 8px 10px;
  font-size: 12px;
}

.ext-alert--err {
  background: rgba(239, 68, 68, 0.18);
  border: 1px solid rgba(239, 68, 68, 0.45);
  color: #fecaca;
}

.ext-alert--ok {
  background: rgba(34, 197, 94, 0.18);
  border: 1px solid rgba(34, 197, 94, 0.45);
  color: #bbf7d0;
}

.ext-muted {
  color: rgba(244, 244, 248, 0.72);
  font-size: 12px;
}

.ext-logs {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
}

.ext-logs li {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.ext-log-status {
  font-weight: 700;
  color: #86efac;
}

.ext-log-status.is-err {
  color: #fca5a5;
}
</style>
