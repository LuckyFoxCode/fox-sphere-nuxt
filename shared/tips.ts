// Вариативные карточки-подсказки для оверлея `/overlay/scene` (`widget:tips`).
// Язык оверлея — единый English (docs/DESIGN.md, раздел 0.1).
// Новую подсказку достаточно дописать в `OVERLAY_TIPS`.
import type { BossDefinition } from './bosses';
import type { HeroDefinition } from './heroes';
import { BOSS_FLOORS, TOWER_FLOORS } from './tower';

/** Сколько карточка висит на экране (6–8 с) */
export const TIP_SHOW_MS = 7_500;
/** Пауза между показами: случайно в диапазоне 15–20 минут */
export const TIP_INTERVAL_MIN_MS = 15 * 60_000;
export const TIP_INTERVAL_MAX_MS = 20 * 60_000;
/** Если сцена занята (рулетка, рейд-босс, лотерея, алерт), проверяем снова через 30 с */
export const TIP_RETRY_MS = 30_000;

export type TipKind = 'command' | 'catalog' | 'live' | 'site';
export type TipIcon = 'tower' | 'duel' | 'spin' | 'fish' | 'profile';
export type TipLiveMetric = 'holders' | 'circulation';

export type TipCommandItem = {
  id: string;
  kind: 'command';
  icon: TipIcon;
  command: string;
  eyebrow: string;
  title: string;
  subtitle: string;
};

export type TipCatalogItem = {
  id: string;
  kind: 'catalog';
  source: 'heroes' | 'bosses';
  eyebrow: string;
};

export type TipLiveItem = {
  id: string;
  kind: 'live';
  metric: TipLiveMetric;
  eyebrow: string;
  label: string;
  subtitle: string;
};

export type TipSiteItem = {
  id: string;
  kind: 'site';
  command: string;
  eyebrow: string;
  title: string;
  subtitle: string;
};

export type OverlayTip = TipCommandItem | TipCatalogItem | TipLiveItem | TipSiteItem;

export const OVERLAY_TIPS: readonly OverlayTip[] = [
  {
    id: 'cmd-tower',
    kind: 'command',
    icon: 'tower',
    command: '!tower',
    eyebrow: 'Hero tower',
    title: `Climb ${TOWER_FLOORS} floors`,
    subtitle: '7 runs a day, a boss every 5 floors.',
  },
  {
    id: 'cmd-duel',
    kind: 'command',
    icon: 'duel',
    command: '!duel',
    eyebrow: 'PvP arena',
    title: 'Challenge chat',
    subtitle: 'Wager 50 coins against a viewer or the bot.',
  },
  {
    id: 'cmd-spin',
    kind: 'command',
    icon: 'spin',
    command: '!spin',
    eyebrow: 'Roulette',
    title: 'Spin for the bank',
    subtitle: 'Try your luck for coins and rare drops.',
  },
  {
    id: 'cmd-fish',
    kind: 'command',
    icon: 'fish',
    command: '!fish',
    eyebrow: 'Mini-game',
    title: 'Free daily catch',
    subtitle: 'Cast a line for coins and rare chests.',
  },
  {
    id: 'cmd-profile',
    kind: 'command',
    icon: 'profile',
    command: '!profile',
    eyebrow: 'Viewer card',
    title: 'Show your stats',
    subtitle: 'Level, rank, coins, and hero on stream.',
  },
  {
    id: 'catalog-hero',
    kind: 'catalog',
    source: 'heroes',
    eyebrow: 'Hero spotlight',
  },
  {
    id: 'catalog-boss',
    kind: 'catalog',
    source: 'bosses',
    eyebrow: 'Boss file',
  },
  {
    id: 'live-holders',
    kind: 'live',
    metric: 'holders',
    eyebrow: 'Channel pool',
    label: 'viewers in pool',
    subtitle: 'Active balances tracked on the site.',
  },
  {
    id: 'live-circulation',
    kind: 'live',
    metric: 'circulation',
    eyebrow: 'Economy',
    label: 'coins in circulation',
    subtitle: 'Earned through chat, streaks, and games.',
  },
  {
    id: 'site-guide',
    kind: 'site',
    command: '!site',
    eyebrow: 'Channel guide',
    title: 'Explore Fox Sphere',
    subtitle: 'Commands, heroes, achievements, and rankings.',
  },
  {
    id: 'site-profile',
    kind: 'site',
    command: '!site',
    eyebrow: 'Viewer site',
    title: 'Track your progress',
    subtitle: 'Log in with Twitch to see coin history and streaks.',
  },
];

export const pickTipDelayMs = (
  random: () => number = Math.random,
  minMs: number = TIP_INTERVAL_MIN_MS,
  maxMs: number = TIP_INTERVAL_MAX_MS,
): number => {
  const low = Math.min(minMs, maxMs);
  const high = Math.max(minMs, maxMs);
  const clamped = Math.min(1, Math.max(0, random()));
  return Math.round(low + (high - low) * clamped);
};

// Перемешивание Фишера–Йетса без мутации исходного массива
export const shuffleItems = <T>(items: readonly T[], random: () => number = Math.random): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.min(0.999999, Math.max(0, random())) * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
};

export type ShuffleBag<T> = {
  next: () => T | null;
};

// Shuffle bag: каждый элемент выходит ровно раз за круг; на стыке кругов последний не повторяется сразу
export const createShuffleBag = <T>(items: readonly T[], random: () => number = Math.random): ShuffleBag<T> => {
  let bag: T[] = [];
  let last: T | undefined;
  let hasLast = false;

  const refill = () => {
    const nextBag = shuffleItems(items, random);
    if (hasLast && nextBag.length > 1 && nextBag[nextBag.length - 1] === last) {
      const swapIndex = Math.floor(Math.min(0.999999, Math.max(0, random())) * (nextBag.length - 1));
      [nextBag[nextBag.length - 1], nextBag[swapIndex]] = [nextBag[swapIndex]!, nextBag[nextBag.length - 1]!];
    }
    bag = nextBag;
  };

  return {
    next: () => {
      if (items.length === 0) return null;
      if (bag.length === 0) refill();
      const item = bag.pop()!;
      last = item;
      hasLast = true;
      return item;
    },
  };
};

export type ResolvedCatalogEntry = {
  kind: 'hero' | 'boss';
  id: string;
  name: string;
  imageSrc: string | null;
  detail: string;
};

const bossFloorById = new Map<string, number>();
for (const [floor, bossId] of Object.entries(BOSS_FLOORS)) {
  if (!bossFloorById.has(bossId)) bossFloorById.set(bossId, Number(floor));
}

export const formatHeroTip = (hero: HeroDefinition): ResolvedCatalogEntry => {
  const priceText = hero.price === 0 ? 'Starter' : `${hero.price.toLocaleString('en-US')} coins`;
  return {
    kind: 'hero',
    id: hero.id,
    name: hero.name,
    imageSrc: null,
    detail: `${priceText} · HP ${hero.baseStats.health} · ATK ${hero.baseStats.attack}`,
  };
};

export const formatBossTip = (boss: BossDefinition): ResolvedCatalogEntry => {
  const floor = bossFloorById.get(boss.id);
  const detail = floor ? `Floor ${floor} · Tower boss` : 'Tower boss';
  return {
    kind: 'boss',
    id: boss.id,
    name: boss.name,
    imageSrc: `/assets/bosses/${boss.id}/portrait.webp`,
    detail,
  };
};

export type LiveTipStats = {
  holders: number;
  circulation: number;
};

export const formatTipNumber = (value: number): string => Math.max(0, Math.round(value)).toLocaleString('en-US');

export const resolveLiveTipValue = (item: TipLiveItem, stats: LiveTipStats | null): string | null => {
  if (!stats) return null;
  const raw = stats[item.metric];
  if (!Number.isFinite(raw) || raw <= 0) return null;
  return formatTipNumber(raw);
};

export type OverlayQuietState = {
  stageOwner: string | null;
  raidBossActive: boolean;
  lotteryClaimed: boolean;
  rouletteBusy: boolean;
  hasAlert: boolean;
};

// Подсказка молчит во время рулетки, рейд-босса, лотереи, любых окон сцены и активных алертов
export const isOverlayBusyForTips = (state: OverlayQuietState): boolean =>
  state.stageOwner !== null ||
  state.raidBossActive ||
  state.lotteryClaimed ||
  state.rouletteBusy ||
  state.hasAlert;
