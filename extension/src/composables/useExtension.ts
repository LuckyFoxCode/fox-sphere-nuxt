import { computed, onBeforeUnmount, onMounted, ref, shallowRef, type Component } from 'vue';
import type { ExtCatalogHero, ExtCatalogResponse, ExtMeResponse } from '../../../shared/extension';
import {
  fetchCatalog,
  fetchMe,
  getApiBase,
  postAscendHero,
  postBuyFruit,
  postBuyHero,
  postUseHero,
  postUseSkin,
} from '../api';
import {
  detectInitialLocale,
  fill,
  formatExtError,
  LOCALE_STORAGE_KEY,
  MESSAGES,
  saveLocale,
  type ExtLocale,
} from '../i18n';
import {
  EMPTY_STATUS,
  hasTwitchHelper,
  requestTwitchIdShare,
  subscribeTwitchAuth,
  type TwitchAuthState,
  type TwitchViewContext,
} from '../twitch';

export type TabId = 'shop' | 'heroes' | 'profile';
export type ToastState = { kind: 'ok' | 'err'; text: string };
export type DevMockMode = 'guest' | 'viewer' | 'newbie';
export type DevViewport = 'auto' | 'normal' | 'theatre';

type MockModule = typeof import('../mock');

export function useExtension() {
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
  let mockMod: MockModule | null = null;
  let devToolbarLoaded = false;

  const ensureMockModule = async (): Promise<MockModule | null> => {
    if (!import.meta.env.DEV) return null;
    if (!mockMod) {
      mockMod = await import('../mock');
    }
    if (!devToolbarLoaded) {
      devToolbarLoaded = true;
      const mod = await import('../components/DevToolbar.vue');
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
  const heroCount = computed(() => viewer.value?.heroes.length ?? 0);

  const viewportClass = computed(() => {
    if (isDev && devViewport.value === 'normal') return 'is-dev-normal';
    if (isDev && devViewport.value === 'theatre') return 'is-dev-theatre';
    if (viewCtx.value.isFullScreen) return 'is-fullscreen';
    if (viewCtx.value.isTheatreMode) return 'is-theatre';
    return '';
  });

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
        if (ctx.language && !localStorage.getItem(LOCALE_STORAGE_KEY)) {
          locale.value = detectInitialLocale(ctx.language);
        }
      },
    );
  });

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown);
    if (toastTimer) window.clearTimeout(toastTimer);
  });

  return {
    isDev,
    open,
    activeTab,
    locale,
    t,
    auth,
    useMock,
    mockMode,
    devViewport,
    devToolbarComp,
    catalog,
    me,
    loadingCatalog,
    loadingMe,
    catalogError,
    busyKey,
    toast,
    isLinked,
    viewer,
    heroCount,
    viewportClass,
    setLocale,
    loadCatalog,
    loadMe,
    refreshAll,
    onShareId,
    onBuyHero,
    onBuyFruit,
    onEquipHero,
    onUseSkin,
    onAscendHero,
    toggleOpen,
    closePanel,
    setDevMockMode,
  };
}
