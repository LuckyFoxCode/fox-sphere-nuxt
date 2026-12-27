<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, type Component } from 'vue';
import type { ExtCatalogHero, ExtCatalogResponse, ExtMeResponse } from '../../shared/extension';
import {
  fetchCatalog,
  fetchMe,
  getApiBase,
  postAscendHero,
  postBuyFruit,
  postBuyHero,
  postUseHero,
  postUseSkin,
} from './api';
import ExtIcon from './components/ExtIcon.vue';
import HeroesTab from './components/HeroesTab.vue';
import ProfileTab from './components/ProfileTab.vue';
import ShopTab from './components/ShopTab.vue';
import {
  detectInitialLocale,
  fill,
  formatExtError,
  formatNumber,
  LOCALE_SHORT,
  LOCALES,
  MESSAGES,
  saveLocale,
  type ExtLocale,
} from './i18n';
import {
  EMPTY_STATUS,
  hasTwitchHelper,
  requestTwitchIdShare,
  subscribeTwitchAuth,
  type TwitchAuthState,
  type TwitchViewContext,
} from './twitch';

type TabId = 'shop' | 'heroes' | 'profile';
type ToastState = { kind: 'ok' | 'err'; text: string };
type DevMockMode = 'guest' | 'viewer' | 'newbie';
type DevViewport = 'auto' | 'normal' | 'theatre';

const isDev = import.meta.env.DEV;

const open = ref(false);
const activeTab = ref<TabId>('shop');
const locale = ref<ExtLocale>(detectInitialLocale());
const t = computed(() => MESSAGES[locale.value]);

const auth = ref<TwitchAuthState>({
  source: 'waiting',
  token: null,
  channelId: null,
  authUserId: null,
  status: EMPTY_STATUS,
});

const viewCtx = ref<TwitchViewContext>({
  isFullScreen: false,
  isTheatreMode: false,
  arePlayerControlsVisible: true,
  language: null,
});

// Dev-мок (динамически импортируется только в dev-режиме вне Twitch)
const useMock = ref(false);
const mockMode = ref<DevMockMode>('viewer');
const devViewport = ref<DevViewport>('auto');
const devToolbarComp = shallowRef<Component | null>(null);
type MockModule = typeof import('./mock');
let mockMod: MockModule | null = null;
let devToolbarLoaded = false;

const ensureMockModule = async (): Promise<MockModule | null> => {
  if (!import.meta.env.DEV) return null;
  if (!mockMod) {
    mockMod = await import('./mock');
  }
  if (!devToolbarLoaded) {
    devToolbarLoaded = true;
    const mod = await import('./components/DevToolbar.vue');
    devToolbarComp.value = mod.default;
  }
  return mockMod;
};

const catalog = ref<ExtCatalogResponse | null>(null);
const me = ref<ExtMeResponse | null>(null);
const loadingCatalog = ref(false);
const loadingMe = ref(false);
const catalogError = ref<string | null>(null);
const busyKey = ref<string | null>(null);
const toast = ref<ToastState | null>(null);
let toastTimer: number | undefined;

const showToast = (kind: 'ok' | 'err', text: string) => {
  toast.value = { kind, text };
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.value = null;
  }, 3800);
};

const isLinked = computed(() => (useMock.value ? mockMode.value !== 'guest' : auth.value.status.isLinked));
const viewer = computed(() => (me.value?.registered ? me.value.viewer : null));

const setLocale = (next: ExtLocale) => {
  locale.value = next;
  saveLocale(next);
};

const loadCatalog = async () => {
  loadingCatalog.value = true;
  catalogError.value = null;
  const res = useMock.value
    ? await (await ensureMockModule())!.mockFetchCatalog()
    : await fetchCatalog(auth.value.token);
  loadingCatalog.value = false;
  if (res.ok) {
    catalog.value = res.data;
  } else {
    catalogError.value = formatExtError(res.error, locale.value);
  }
};

const loadMe = async () => {
  if (!isLinked.value) {
    me.value = null;
    return;
  }
  loadingMe.value = true;
  const res = useMock.value
    ? await (await ensureMockModule())!.mockFetchMe(mockMode.value)
    : await fetchMe(auth.value.token);
  loadingMe.value = false;
  if (res.ok) {
    me.value = res.data;
  } else if (res.error.code === 'ID_SHARE_REQUIRED') {
    me.value = null;
  } else {
    showToast('err', formatExtError(res.error, locale.value));
  }
};

const refreshAll = async () => {
  await Promise.all([loadCatalog(), loadMe()]);
};

const onShareId = async () => {
  if (useMock.value) {
    mockMode.value = 'viewer';
    await loadMe();
    return;
  }
  const ok = requestTwitchIdShare();
  if (!ok) {
    showToast('err', formatExtError({ code: 'UNCONFIGURED', message: 'Unavailable outside Twitch.' }, locale.value));
  }
};

const heroNameById = (heroId: string): string =>
  catalog.value?.heroes.find((h) => h.id === heroId)?.name ??
  viewer.value?.heroes.find((h) => h.heroId === heroId)?.name ??
  heroId;

const onBuyHero = async (hero: ExtCatalogHero) => {
  if (!isLinked.value) {
    await onShareId();
    return;
  }
  busyKey.value = `buy:${hero.id}`;
  const res = useMock.value
    ? await (await ensureMockModule())!.mockBuyHero(hero.id)
    : await postBuyHero(auth.value.token, hero.id);
  busyKey.value = null;
  if (res.ok) {
    showToast('ok', fill(t.value.toast.boughtHero, { name: hero.name }));
    await loadMe();
  } else {
    showToast('err', formatExtError(res.error, locale.value));
  }
};

const onBuyFruit = async (heroId: string) => {
  if (!isLinked.value) {
    await onShareId();
    return;
  }
  busyKey.value = `fruit:${heroId}`;
  const res = useMock.value
    ? await (await ensureMockModule())!.mockBuyFruit(heroId)
    : await postBuyFruit(auth.value.token, heroId);
  busyKey.value = null;
  if (res.ok) {
    showToast('ok', fill(t.value.toast.boughtFruit, { name: heroNameById(heroId), lvl: res.data.level }));
    await loadMe();
  } else {
    showToast('err', formatExtError(res.error, locale.value));
  }
};

const onEquipHero = async (heroId: string) => {
  if (!isLinked.value) {
    await onShareId();
    return;
  }
  busyKey.value = `use:${heroId}`;
  const res = useMock.value
    ? await (await ensureMockModule())!.mockUseHero(heroId)
    : await postUseHero(auth.value.token, heroId);
  busyKey.value = null;
  if (res.ok) {
    showToast('ok', fill(t.value.toast.equippedHero, { name: heroNameById(heroId) }));
    await loadMe();
  } else {
    showToast('err', formatExtError(res.error, locale.value));
  }
};

const onUseSkin = async (heroId: string, skinTier: number | null) => {
  if (!isLinked.value) {
    await onShareId();
    return;
  }
  busyKey.value = `skin:${heroId}`;
  const res = useMock.value
    ? await (await ensureMockModule())!.mockUseSkin(skinTier, heroId)
    : await postUseSkin(auth.value.token, skinTier, heroId);
  busyKey.value = null;
  if (res.ok) {
    showToast('ok', t.value.toast.changedSkin);
    await loadMe();
  } else {
    showToast('err', formatExtError(res.error, locale.value));
  }
};

const onAscendHero = async (heroId: string) => {
  if (!isLinked.value) {
    await onShareId();
    return;
  }
  busyKey.value = `ascend:${heroId}`;
  const res = useMock.value
    ? await (await ensureMockModule())!.mockAscendHero(heroId)
    : await postAscendHero(auth.value.token, heroId);
  busyKey.value = null;
  if (res.ok) {
    showToast(
      'ok',
      fill(t.value.toast.ascendedHero, {
        name: heroNameById(heroId),
        stars: '★'.repeat(res.data.ascension),
      }),
    );
    await loadMe();
  } else {
    showToast('err', formatExtError(res.error, locale.value));
  }
};

const toggleOpen = async () => {
  open.value = !open.value;
  if (open.value && !catalog.value) {
    await refreshAll();
  }
};

const closePanel = () => {
  open.value = false;
};

const onKeydown = (ev: KeyboardEvent) => {
  if (ev.key === 'Escape' && open.value) {
    closePanel();
  }
};

const setDevMockMode = async (mode: DevMockMode) => {
  mockMode.value = mode;
  await loadMe();
};

const viewportClass = computed(() => {
  if (isDev && devViewport.value === 'normal') return 'is-dev-normal';
  if (isDev && devViewport.value === 'theatre') return 'is-dev-theatre';
  if (viewCtx.value.isFullScreen) return 'is-fullscreen';
  if (viewCtx.value.isTheatreMode) return 'is-theatre';
  return '';
});

const heroCount = computed(() => viewer.value?.heroes.length ?? 0);

onMounted(async () => {
  window.addEventListener('keydown', onKeydown);

  if (isDev) {
    const params = new URLSearchParams(window.location.search);
    const apiBase = getApiBase();
    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    // В dev-режиме включаем мок при явном ?mock=1 или вне iframe Twitch (скрипт twitch-ext.min.js
    // всё равно создаёт window.Twitch.ext даже в обычной вкладке браузера).
    if (params.get('mock') === '1' || (!inIframe && (!hasTwitchHelper() || !apiBase || apiBase.includes('localhost')))) {
      useMock.value = true;
      const modeParam = params.get('mode');
      if (modeParam === 'guest' || modeParam === 'newbie' || modeParam === 'viewer') {
        mockMode.value = modeParam;
      }
      await ensureMockModule();
      if (params.get('open') === '1') {
        open.value = true;
        await refreshAll();
      }
      return;
    }
  }

  subscribeTwitchAuth(
    (state) => {
      const prevLinked = auth.value.status.isLinked;
      const hadToken = Boolean(auth.value.token);
      auth.value = state;

      if (!open.value) return;
      if (!catalog.value && !loadingCatalog.value && (!hadToken || state.token)) {
        void loadCatalog();
      }
      if (state.status.isLinked && (!prevLinked || !me.value)) {
        void loadMe();
      }
    },
    (ctx) => {
      viewCtx.value = ctx;
      if (ctx.language && !localStorage.getItem('fox-sphere-ext-locale')) {
        locale.value = detectInitialLocale(ctx.language);
      }
    },
  );
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  if (toastTimer) window.clearTimeout(toastTimer);
});
</script>

<template>
  <div class="ext-root" :class="viewportClass">
    <!-- Превью-фон только в dev-режиме с имитацией плеера -->
    <div v-if="isDev && devViewport !== 'auto'" class="dev-stage-hint" aria-hidden="true">
      <span>{{ devViewport === 'normal' ? '900 × 506' : '1280 × 720' }}</span>
    </div>

    <!-- Клик мимо закрывает окно -->
    <div v-if="open" class="ext-backdrop" @click="closePanel" />

    <!-- Свёрнутая кнопка-пилюля у правого края плеера -->
    <button
      type="button"
      class="ext-fab fox-glass-pill"
      :class="{ 'is-open': open }"
      :aria-expanded="open"
      :aria-label="open ? t.closeOverlay : t.openOverlay"
      @click="toggleOpen"
    >
      <ExtIcon :name="open ? 'close' : 'fox'" class="fab-icon" />
      <span class="fab-label">{{ t.brand }}</span>
    </button>

    <!-- Главное стеклянное окно Fox Glass -->
    <Transition name="fox-panel">
      <section
        v-if="open"
        class="ext-panel fox-glass-strong"
        role="dialog"
        aria-modal="false"
        :aria-label="t.brand"
      >
        <div class="fox-corners" aria-hidden="true" />

        <header class="ext-header">
          <div class="brand">
            <span class="brand-mark">
              <ExtIcon name="fox" class="brand-icon" />
            </span>
            <span class="brand-title">{{ t.brand }}</span>
          </div>

          <div class="header-right">
            <div v-if="viewer" class="header-coins fox-mono">
              <ExtIcon name="coin" class="coin-icon" />
              {{ formatNumber(viewer.coins, locale) }}
            </div>

            <div class="header-locales" role="group" :aria-label="t.profile.language">
              <button
                v-for="code in LOCALES"
                :key="code"
                type="button"
                class="locale-chip"
                :class="{ 'is-active': locale === code }"
                @click="setLocale(code)"
              >
                {{ LOCALE_SHORT[code] }}
              </button>
            </div>

            <button
              type="button"
              class="icon-btn"
              :title="t.refresh"
              :aria-label="t.refresh"
              :disabled="loadingCatalog || loadingMe"
              @click="refreshAll"
            >
              <ExtIcon name="refresh" class="ctrl-icon" :class="{ 'fox-spin': loadingCatalog || loadingMe }" />
            </button>

            <button
              type="button"
              class="icon-btn"
              :title="t.closeOverlay"
              :aria-label="t.closeOverlay"
              @click="closePanel"
            >
              <ExtIcon name="close" class="ctrl-icon" />
            </button>
          </div>
        </header>

        <!-- Навигация по 3 вкладкам -->
        <nav class="ext-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            class="tab-btn"
            :class="{ 'is-active': activeTab === 'shop' }"
            :aria-selected="activeTab === 'shop'"
            @click="activeTab = 'shop'"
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
            @click="activeTab = 'heroes'"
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
            @click="activeTab = 'profile'"
          >
            <ExtIcon name="profile" class="tab-icon" />
            {{ t.tabs.profile }}
          </button>
        </nav>

        <!-- Плашка гостя (пока не поделён Twitch ID) -->
        <div v-if="!isLinked && activeTab !== 'profile'" class="share-banner">
          <div class="share-copy">
            <strong>{{ auth.source === 'waiting' && !useMock ? t.shareBanner.waiting : t.shareBanner.title }}</strong>
            <span>{{ t.shareBanner.body }}</span>
          </div>
          <button type="button" class="fox-btn fox-btn--brass fox-btn--sm" @click="onShareId">
            {{ t.shareBanner.cta }}
          </button>
        </div>

        <!-- Тело с внутренней прокруткой -->
        <main class="ext-body fox-scroll">
          <!-- Ошибка загрузки каталога -->
          <div v-if="catalogError && !catalog" class="error-state fox-glass-row">
            <p>{{ catalogError }}</p>
            <button type="button" class="fox-btn fox-btn--brass fox-btn--sm" @click="loadCatalog">
              {{ t.errorBox.retry }}
            </button>
          </div>

          <!-- Первая загрузка (скелетоны) -->
          <div v-else-if="loadingCatalog && !catalog" class="skeleton-grid" aria-busy="true">
            <div v-for="n in 6" :key="n" class="fox-skeleton skeleton-card" />
          </div>

          <Transition v-else-if="catalog" name="fox-tab" mode="out-in">
            <ShopTab
              v-if="activeTab === 'shop'"
              key="shop"
              :catalog="catalog"
              :viewer="viewer"
              :is-linked="isLinked"
              :busy-key="busyKey"
              :locale="locale"
              :t="t"
              @buy-hero="onBuyHero"
              @buy-fruit="onBuyFruit"
              @equip-hero="onEquipHero"
              @share-id="onShareId"
            />
            <HeroesTab
              v-else-if="activeTab === 'heroes'"
              key="heroes"
              :catalog="catalog"
              :viewer="viewer"
              :busy-key="busyKey"
              :locale="locale"
              :t="t"
              @equip-hero="onEquipHero"
              @buy-fruit="onBuyFruit"
              @use-skin="onUseSkin"
              @ascend-hero="onAscendHero"
            />
            <ProfileTab
              v-else
              key="profile"
              :viewer="viewer"
              :registered="Boolean(me?.registered)"
              :is-linked="isLinked"
              :site-url="catalog.siteUrl"
              :loading="loadingMe"
              :locale="locale"
              :t="t"
              @refresh="loadMe"
              @share-id="onShareId"
              @set-locale="setLocale"
            />
          </Transition>
        </main>

        <!-- Уведомление об успехе / ошибке -->
        <Transition name="fox-toast">
          <div
            v-if="toast"
            class="ext-toast"
            :class="toast.kind === 'ok' ? 'is-ok' : 'is-err'"
            role="status"
          >
            {{ toast.text }}
          </div>
        </Transition>
      </section>
    </Transition>

    <!-- Dev-панель (полностью вырезается из прод-сборки `.zip`) -->
    <component
      :is="devToolbarComp"
      v-if="devToolbarComp && useMock"
      :mock-mode="mockMode"
      :dev-viewport="devViewport"
      @set-mode="setDevMockMode"
      @set-viewport="devViewport = $event"
    />
  </div>
</template>

<style scoped>
.ext-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 1;
}

.ext-root.is-dev-normal {
  width: 900px;
  height: 506px;
  inset: 0 auto auto 0;
  border: 1px dashed rgba(235, 204, 148, 0.5);
}

.ext-root.is-dev-theatre {
  width: 1280px;
  height: 720px;
  inset: 0 auto auto 0;
  border: 1px dashed rgba(235, 204, 148, 0.5);
}

.dev-stage-hint {
  position: absolute;
  top: 8px;
  left: 8px;
  font-size: 10px;
  color: rgba(240, 203, 136, 0.85);
  background: rgba(12, 14, 21, 0.8);
  padding: 2px 6px;
  border-radius: 6px;
}

.ext-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  background: rgba(5, 7, 12, 0.24);
}

.ext-fab {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 13px;
  border-radius: 999px;
  color: var(--glass-brass-text);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
  z-index: 5;
  transition:
    border-color 160ms var(--glass-ease-out),
    transform 160ms var(--glass-ease-out),
    opacity 160ms var(--glass-ease-out);
}

.ext-fab:hover {
  border-color: rgba(240, 203, 136, 0.68);
  transform: translateY(-50%) translateX(-2px);
}

.ext-fab.is-open {
  opacity: 0;
  pointer-events: none;
}

.fab-icon {
  width: 17px;
  height: 17px;
  color: var(--glass-brass-soft);
}

.fab-label {
  text-transform: uppercase;
  font-size: 11px;
  letter-spacing: 0.08em;
}

/* Главное окно: 50–65% ширины плеера, не перекрывает контролы Twitch */
.ext-panel {
  position: absolute;
  right: clamp(10px, 1.8vw, 24px);
  top: clamp(10px, 2.8vh, 26px);
  bottom: clamp(56px, 9.5vh, 84px);
  width: min(760px, 64vw, calc(100% - 20px));
  pointer-events: auto;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 6;
}

.ext-root.is-theatre .ext-panel {
  width: min(820px, 60vw, calc(100% - 24px));
}

.ext-root.is-fullscreen .ext-panel {
  width: min(880px, 52vw, calc(100% - 32px));
}

.ext-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 15px 10px;
  border-bottom: 1px solid var(--glass-divider);
  flex-shrink: 0;
  position: relative;
  z-index: 4;
}

.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid rgba(235, 204, 148, 0.34);
  background: rgba(230, 181, 102, 0.12);
  color: var(--glass-brass-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-icon {
  width: 17px;
  height: 17px;
}

.brand-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--glass-ink);
  white-space: nowrap;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}

.header-coins {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(235, 204, 148, 0.36);
  background: rgba(230, 181, 102, 0.12);
  color: var(--glass-brass-text);
  font-size: 12px;
  font-weight: 700;
}

.coin-icon {
  width: 14px;
  height: 14px;
  color: var(--glass-brass);
}

.header-locales {
  display: inline-flex;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 10, 16, 0.5);
  overflow: hidden;
}

.locale-chip {
  border: 0;
  background: transparent;
  color: var(--glass-subtle);
  padding: 4px 6px;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}

.locale-chip.is-active {
  background: var(--glass-brass-dim);
  color: var(--glass-brass-text);
}

.icon-btn {
  width: 28px;
  height: 28px;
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
  width: 14px;
  height: 14px;
}

.ext-tabs {
  display: flex;
  gap: 6px;
  padding: 8px 15px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  flex-shrink: 0;
  position: relative;
  z-index: 4;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--glass-muted);
  font-size: 12px;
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
  width: 14px;
  height: 14px;
}

.tab-count {
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  color: var(--glass-ink);
}

.share-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 15px;
  border-bottom: 1px solid rgba(235, 204, 148, 0.22);
  background: linear-gradient(90deg, rgba(230, 181, 102, 0.14), rgba(230, 181, 102, 0.04));
  flex-shrink: 0;
  position: relative;
  z-index: 4;
}

.share-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  font-size: 11px;
  min-width: 0;
}

.share-copy strong {
  color: var(--glass-brass-text);
  font-size: 11px;
}

.share-copy span {
  color: var(--glass-muted);
}

.ext-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 15px 16px;
  position: relative;
  z-index: 4;
}

.error-state {
  padding: 20px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  font-size: 12px;
  color: var(--glass-danger);
}

.error-state p {
  margin: 0;
}

.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 9px;
}

.skeleton-card {
  height: 158px;
}

.ext-toast {
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  z-index: 10;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  max-width: calc(100% - 28px);
  text-align: center;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

.ext-toast.is-ok {
  border: 1px solid var(--glass-ok-border);
  background: rgba(15, 36, 24, 0.96);
  color: var(--glass-ok);
}

.ext-toast.is-err {
  border: 1px solid var(--glass-danger-border);
  background: rgba(42, 16, 20, 0.96);
  color: var(--glass-danger);
}

/* Компактный режим для узких окон (< 560px) */
@media (max-width: 560px) {
  .header-locales {
    display: none;
  }

  .brand-title {
    font-size: 12px;
  }

  .tab-btn {
    padding: 6px 9px;
    font-size: 11px;
  }

  .share-banner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
