// Контракты Twitch Extension (`/api/ext/*` и внутренний канал `/internal/ext/hero`).
// Пакет `extension/` импортирует отсюда только типы (`import type`), чтобы не тащить серверную логику в `.zip`.
import type { HeroAccess, HeroAscension, HeroRole, HeroStats } from './heroes';
import type { SiteLocale } from './siteLocale';

export type ExtErrorCode =
  | 'UNCONFIGURED'
  | 'UNAUTHORIZED'
  | 'ID_SHARE_REQUIRED'
  | 'VIEWER_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'INVALID_REQUEST'
  | 'BOT_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'UNKNOWN_HERO'
  | 'HERO_NOT_RELEASED'
  | 'ROLE_ONLY_HERO'
  | 'ALREADY_OWNED'
  | 'INSUFFICIENT_FUNDS'
  | 'MAX_LEVEL'
  | 'ACCESS_DENIED'
  | 'NOT_OWNED'
  | 'ALREADY_ACTIVE'
  | 'NO_EVOLUTIONS'
  | 'INVALID_SKIN_TIER'
  | 'SKIN_LOCKED'
  | 'ASCEND_NOT_ELIGIBLE'
  | 'ASCEND_NEED_LEVEL'
  | 'ASCEND_MAX';

export type ExtErrorDetails = {
  coins?: number;
  price?: number;
  shortfall?: number;
  needLevel?: number;
  currentLevel?: number;
  nextAscension?: 1 | 2;
  requiredRole?: 'sub' | 'mod' | 'supermod';
};

export type ExtErrorResponse = {
  code: ExtErrorCode;
  message: string;
  details?: ExtErrorDetails;
};

export type ExtLocalizedText = Record<SiteLocale, string>;

export type ExtHeroPassiveInfo = {
  name: ExtLocalizedText;
  combat1v1: Record<1 | 2 | 3, ExtLocalizedText>;
  combatRaid: Record<1 | 2 | 3, ExtLocalizedText>;
  nonCombat: ExtLocalizedText;
  short1v1: Record<1 | 2 | 3, ExtLocalizedText>;
  shortRaid: Record<1 | 2 | 3, ExtLocalizedText>;
  shortNonCombat: ExtLocalizedText;
};

export type ExtCatalogHero = {
  id: string;
  name: string;
  role: HeroRole;
  access: HeroAccess;
  price: number;
  maxLevel: number;
  baseStats: HeroStats;
  growth: Omit<HeroStats, 'speed'>;
  evolutions: readonly { minLevel: number; suffix: string }[];
  canAscend: boolean;
  ascensionMultipliers?: readonly [number, number];
  hasPortrait: boolean;
};

export type ExtCatalogResponse = {
  heroes: ExtCatalogHero[];
  maxStats: HeroStats;
  fruitPricePerLevel: number;
  ascensionMinLevel: number;
  ascensionCosts: Record<1 | 2, number>;
  rolePassives: Record<HeroRole, ExtHeroPassiveInfo>;
  siteUrl: string;
};

export type ExtViewerHero = {
  heroId: string;
  name: string;
  role: HeroRole;
  access: HeroAccess;
  level: number;
  maxLevel: number;
  xp: number;
  xpToNext: number;
  isActive: boolean;
  skinTier: number | null;
  skin: string;
  unlockedSkinTiers: number[];
  ascension: HeroAscension;
  canAscend: boolean;
  nextAscensionPrice: number | null;
  fruitPrice: number | null;
  towerFloor: number;
  stats: HeroStats;
  passiveTier: 1 | 2 | 3;
  accessible: boolean;
};

export type ExtAchievementSummary = {
  category: string;
  title: string;
  level: number;
  rarity: number;
  value: number;
};

export type ExtAchievementItem = {
  id: string;
  title: string;
  unit: string;
  level: number;
  maxLevel: number;
  rarity: number;
  value: number;
  next: number | null;
  squad: boolean;
  nextReq: { heroes: number; floor: number } | null;
  /** Относительный ключ готовой картинки без префикса и `.webp` (например `pivo/tier-2`), либо null для SVG. */
  artKey: string | null;
};

export type ExtRankInfo = {
  title: string;
  gradient: string;
  tier: number;
  iconTier: number;
};

export type ExtViewerProfile = {
  username: string;
  avatar: string;
  coins: number;
  lvl: number;
  xp: number;
  xpStart: number;
  xpNext: number;
  rank: ExtRankInfo;
  isBroadcaster: boolean;
  isSubscriber: boolean;
  isMod: boolean;
  isFounder: boolean;
  isVip: boolean;
  activeHeroId: string;
  activeHeroSkin: string;
  heroes: ExtViewerHero[];
  ownedHeroIds: string[];
  stats: {
    towerBest: number;
    duelWins: number;
    duelLosses: number;
    botWins: number;
    botBestStreak: number;
    bossFights: number;
    bossWins: number;
    spinsCount: number;
    bestStreak: number;
  };
  achievements: {
    earnedCount: number;
    totalCount: number;
    top: ExtAchievementSummary[];
    items: ExtAchievementItem[];
  };
};

export type ExtMeResponse = {
  registered: boolean;
  viewer: ExtViewerProfile | null;
};

export type ExtBuyHeroRequest = { heroId: string };
export type ExtBuyFruitRequest = { heroId?: string };
export type ExtUseHeroRequest = { heroId: string };
export type ExtUseSkinRequest = { heroId?: string; skinTier: number | null };
export type ExtAscendHeroRequest = { heroId?: string };

export type ExtBuyHeroResponse = {
  ok: true;
  heroId: string;
  price: number;
  coinsAfter: number;
};

export type ExtBuyFruitResponse = {
  ok: true;
  heroId: string;
  level: number;
  price: number;
  coinsAfter: number;
  skin: string;
};

export type ExtUseHeroResponse = {
  ok: true;
  heroId: string;
  skin: string;
};

export type ExtUseSkinResponse = {
  ok: true;
  heroId: string;
  skin: string;
  skinTier: number | null;
};

export type ExtAscendHeroResponse = {
  ok: true;
  heroId: string;
  ascension: 1 | 2;
  price: number;
  coinsAfter: number;
};

export type ExtBotActionRequest =
  | { action: 'buy-hero'; twitchId: string; isBroadcaster: boolean; heroId: string }
  | { action: 'buy-fruit'; twitchId: string; isBroadcaster: boolean; heroId?: string }
  | { action: 'use-hero'; twitchId: string; isBroadcaster: boolean; heroId: string }
  | { action: 'use-skin'; twitchId: string; isBroadcaster: boolean; heroId?: string; skinTier: number | null }
  | { action: 'ascend-hero'; twitchId: string; isBroadcaster: boolean; heroId?: string };

export type ExtBotActionResult<T = Record<string, unknown>> =
  | T
  | { ok: false; status: number; error: ExtErrorResponse };

const HERO_ID_RE = /^[a-z0-9-]+$/;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const parseRequiredHeroId = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 64 || !HERO_ID_RE.test(trimmed)) return null;
  return trimmed;
};

const parseOptionalHeroId = (value: unknown): { ok: true; heroId?: string } | { ok: false } => {
  if (value === undefined || value === null || value === '') return { ok: true };
  const heroId = parseRequiredHeroId(value);
  return heroId ? { ok: true, heroId } : { ok: false };
};

const parseSkinTier = (value: unknown): { ok: true; skinTier: number | null } | { ok: false } => {
  if (value === null) return { ok: true, skinTier: null };
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 100) {
    return { ok: true, skinTier: value };
  }
  return { ok: false };
};

export const parseExtBuyHeroBody = (body: unknown): ExtBuyHeroRequest | null => {
  const rec = asRecord(body);
  if (!rec) return null;
  const heroId = parseRequiredHeroId(rec.heroId);
  return heroId ? { heroId } : null;
};

export const parseExtUseHeroBody = (body: unknown): ExtUseHeroRequest | null => parseExtBuyHeroBody(body);

export const parseExtBuyFruitBody = (body: unknown): ExtBuyFruitRequest | null => {
  if (body === undefined || body === null) return {};
  const rec = asRecord(body);
  if (!rec) return null;
  const parsed = parseOptionalHeroId(rec.heroId);
  if (!parsed.ok) return null;
  return parsed.heroId ? { heroId: parsed.heroId } : {};
};

export const parseExtAscendHeroBody = (body: unknown): ExtAscendHeroRequest | null => parseExtBuyFruitBody(body);

export const parseExtUseSkinBody = (body: unknown): ExtUseSkinRequest | null => {
  const rec = asRecord(body);
  if (!rec || !('skinTier' in rec)) return null;
  const tier = parseSkinTier(rec.skinTier);
  if (!tier.ok) return null;
  const parsedHero = parseOptionalHeroId(rec.heroId);
  if (!parsedHero.ok) return null;
  return parsedHero.heroId ? { heroId: parsedHero.heroId, skinTier: tier.skinTier } : { skinTier: tier.skinTier };
};

export const parseExtBotActionRequest = (body: unknown): ExtBotActionRequest | null => {
  const rec = asRecord(body);
  if (!rec) return null;
  const action = rec.action;
  const twitchId = typeof rec.twitchId === 'string' ? rec.twitchId.trim() : '';
  const isBroadcaster = rec.isBroadcaster;
  if (!twitchId || twitchId.length > 64 || typeof isBroadcaster !== 'boolean') return null;

  if (action === 'buy-hero') {
    const parsed = parseExtBuyHeroBody(rec);
    return parsed ? { action, twitchId, isBroadcaster, ...parsed } : null;
  }
  if (action === 'use-hero') {
    const parsed = parseExtUseHeroBody(rec);
    return parsed ? { action, twitchId, isBroadcaster, ...parsed } : null;
  }
  if (action === 'buy-fruit') {
    const parsed = parseExtBuyFruitBody(rec);
    return parsed ? { action, twitchId, isBroadcaster, ...parsed } : null;
  }
  if (action === 'ascend-hero') {
    const parsed = parseExtAscendHeroBody(rec);
    return parsed ? { action, twitchId, isBroadcaster, ...parsed } : null;
  }
  if (action === 'use-skin') {
    const parsed = parseExtUseSkinBody(rec);
    return parsed ? { action, twitchId, isBroadcaster, ...parsed } : null;
  }
  return null;
};

const TWITCH_EXT_HOST_RE = /^[a-z0-9-]+\.ext-twitch\.tv$/i;

// Разрешённые Origin для CORS `/api/ext/*`: только домены Twitch Extensions и (в dev) localhost
export const isAllowedExtOrigin = (origin: string | undefined, allowLocalhost = false): boolean => {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    if (url.protocol === 'https:' && TWITCH_EXT_HOST_RE.test(url.hostname)) return true;
    if (
      allowLocalhost &&
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
};
