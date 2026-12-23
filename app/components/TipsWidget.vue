<script setup lang="ts">
// Вариативные карточки-подсказки (widget:tips) в стиле Fox Glass для `/overlay/scene`.
// Без backdrop-filter (OBS). Язык оверлея — единый English.
// Ротация shuffle bag: 7.5 с раз в 15–20 мин, молчит во время рулетки, рейд-босса, лотереи, окон сцены и алертов.
import { BOSSES } from '#shared/bosses';
import { HEROES } from '#shared/heroes';
import {
  OVERLAY_TIPS,
  TIP_RETRY_MS,
  TIP_SHOW_MS,
  createShuffleBag,
  formatBossTip,
  formatHeroTip,
  isOverlayBusyForTips,
  pickTipDelayMs,
  resolveLiveTipValue,
  type LiveTipStats,
  type OverlayTip,
  type ResolvedCatalogEntry,
} from '#shared/tips';
import type { PublicEconomy } from '#shared/viewerSite';

type ActiveTip = {
  key: number;
  tip: OverlayTip;
  entry?: ResolvedCatalogEntry | null;
  value?: string | null;
};

const STATS_CACHE_MS = 5 * 60_000;

const stage = useStageQueueStore();
const raidBoss = useRaidBossStore();
const lottery = useLotteryStore();
const roulette = useRouletteStore();
const alerts = useAlertsStore();

const isBusy = computed(() =>
  isOverlayBusyForTips({
    stageOwner: stage.activeOwner,
    raidBossActive: raidBoss.phase !== 'idle',
    lotteryClaimed: lottery.claimed,
    rouletteBusy: roulette.busy,
    hasAlert: alerts.current !== null,
  }),
);

const tipBag = createShuffleBag(OVERLAY_TIPS);
const heroBag = createShuffleBag(HEROES);
const bossBag = createShuffleBag(BOSSES);

const active = ref<ActiveTip | null>(null);
let seq = 0;
let scheduleTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
let statsCache: { value: LiveTipStats; fetchedAt: number } | null = null;
let unmounted = false;

const clearTimers = () => {
  clearTimeout(scheduleTimer);
  clearTimeout(hideTimer);
  scheduleTimer = undefined;
  hideTimer = undefined;
};

const loadLiveStats = async (): Promise<LiveTipStats | null> => {
  if (statsCache && Date.now() - statsCache.fetchedAt < STATS_CACHE_MS) {
    return statsCache.value;
  }
  try {
    const data = await $fetch<PublicEconomy>('/api/public/economy', { query: { period: '30' } });
    const value: LiveTipStats = {
      holders: data.holders,
      circulation: data.circulation,
    };
    statsCache = { value, fetchedAt: Date.now() };
    return value;
  } catch {
    return statsCache?.value ?? null;
  }
};

const resolveTip = async (tip: OverlayTip): Promise<ActiveTip | null> => {
  if (tip.kind === 'command' || tip.kind === 'site') {
    return { key: ++seq, tip };
  }
  if (tip.kind === 'catalog') {
    if (tip.source === 'heroes') {
      const hero = heroBag.next();
      return hero ? { key: ++seq, tip, entry: formatHeroTip(hero) } : null;
    }
    const boss = bossBag.next();
    return boss ? { key: ++seq, tip, entry: formatBossTip(boss) } : null;
  }
  const stats = await loadLiveStats();
  const formatted = resolveLiveTipValue(tip, stats);
  return formatted ? { key: ++seq, tip, value: formatted } : null;
};

const pickNextTip = async (): Promise<ActiveTip | null> => {
  for (let attempt = 0; attempt < OVERLAY_TIPS.length; attempt++) {
    const candidate = tipBag.next();
    if (!candidate) return null;
    const resolved = await resolveTip(candidate);
    if (resolved) return resolved;
  }
  return null;
};

const scheduleNext = (delayMs: number) => {
  clearTimeout(scheduleTimer);
  if (unmounted) return;
  scheduleTimer = setTimeout(() => {
    void showNext();
  }, delayMs);
};

const hideCurrent = (nextDelayMs: number) => {
  clearTimeout(hideTimer);
  hideTimer = undefined;
  active.value = null;
  scheduleNext(nextDelayMs);
};

const showNext = async () => {
  if (unmounted) return;
  if (isBusy.value) {
    scheduleNext(TIP_RETRY_MS);
    return;
  }
  const next = await pickNextTip();
  if (unmounted) return;
  if (!next) {
    scheduleNext(pickTipDelayMs());
    return;
  }
  if (isBusy.value) {
    scheduleNext(TIP_RETRY_MS);
    return;
  }

  active.value = next;

  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    hideCurrent(pickTipDelayMs());
  }, TIP_SHOW_MS);
};

// Если во время показа началась рулетка, рейд-босс, лотерея или алерт — прячем подсказку сразу
watch(isBusy, (busy) => {
  if (busy && active.value !== null) {
    hideCurrent(TIP_RETRY_MS);
  }
});

onMounted(() => {
  scheduleNext(pickTipDelayMs());
});

onBeforeUnmount(() => {
  unmounted = true;
  clearTimers();
});
</script>

<template>
  <div class="pointer-events-none absolute right-5 bottom-64 z-10 w-[356px]">
    <Transition name="music-fade" mode="out-in">
      <TipCard
        v-if="active"
        :key="active.key"
        :tip="active.tip"
        :entry="active.entry"
        :value="active.value"
        :duration-ms="TIP_SHOW_MS"
      />
    </Transition>
  </div>
</template>
