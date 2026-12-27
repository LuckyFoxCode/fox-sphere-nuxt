// Локальный словарь интерфейса расширения (ru / en / uk).
// Живёт внутри `extension/`, чтобы не тянуть весь `shared/siteText/` в `.zip`.
import type { ExtErrorCode, ExtErrorResponse } from '../../../shared/extension';
import { EN } from './en';
import { RU } from './ru';
import { UK } from './uk';

export type ExtLocale = 'ru' | 'en' | 'uk';
export type HeroRoleKey = 'tank' | 'assassin' | 'fighter' | 'mage' | 'ranger';

export const LOCALE_STORAGE_KEY = 'fox-sphere-ext-locale';

export const LOCALES: readonly ExtLocale[] = ['ru', 'en', 'uk'];

export const LOCALE_SHORT: Record<ExtLocale, string> = {
  ru: 'RU',
  en: 'EN',
  uk: 'UK',
};

export function detectInitialLocale(twitchLang?: string | null): ExtLocale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'ru' || saved === 'en' || saved === 'uk') return saved;
  } catch {
    // localStorage может быть ограничен в sandboxed iframe
  }
  const candidates = [twitchLang, ...(navigator.languages ?? []), navigator.language];
  for (const raw of candidates) {
    if (!raw) continue;
    const code = raw.toLowerCase().split('-')[0];
    if (code === 'ru' || code === 'en' || code === 'uk') return code;
  }
  return 'en';
}

export function saveLocale(locale: ExtLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage restrictions
  }
}

export function formatNumber(value: number, locale: ExtLocale): string {
  const intl = locale === 'ru' ? 'ru-RU' : locale === 'uk' ? 'uk-UA' : 'en-US';
  return value.toLocaleString(intl);
}

export function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? String(params[key]) : match));
}

export interface ExtMessages {
  brand: string;
  openOverlay: string;
  closeOverlay: string;
  refresh: string;
  tabs: {
    shop: string;
    heroes: string;
    profile: string;
    achievements: string;
  };
  shareBanner: {
    title: string;
    body: string;
    cta: string;
    waiting: string;
  };
  notRegistered: {
    title: string;
    body: string;
    retry: string;
  };
  errorBox: {
    retry: string;
  };
  roles: Record<HeroRoleKey, string>;
  access: {
    sub: string;
    mod: string;
    supermod: string;
  };
  shop: {
    searchPlaceholder: string;
    filterAll: string;
    fruitTitle: string;
    fruitSub: string;
    fruitMax: string;
    fruitBuy: string;
    fruitNeedShare: string;
    buy: string;
    confirm: string;
    cancel: string;
    free: string;
    owned: string;
    equipped: string;
    needMore: string;
    available: string;
    roleBonusTitle: string;
    roleBonusHint: string;
    emptySearch: string;
    resetFilters: string;
    evolutionBadge: string;
    ascendBadge: string;
    passiveLabel: string;
  };
  heroes: {
    emptyTitle: string;
    emptyBody: string;
    equip: string;
    equipped: string;
    levelLabel: string;
    maxLevel: string;
    towerFloor: string;
    fruitBtn: string;
    skinLabel: string;
    skinAuto: string;
    skinLv: string;
    skinLocked: string;
    ascendLabel: string;
    ascendBtn: string;
    ascendConfirm: string;
    ascendNeedLv: string;
    ascendMax: string;
    roleExpired: string;
    roleHint: string;
    passiveTier: string;
    xpProgress: string;
  };
  profile: {
    level: string;
    coins: string;
    xp: string;
    roles: {
      broadcaster: string;
      mod: string;
      vip: string;
      sub: string;
      founder: string;
    };
    statsTitle: string;
    towerBest: string;
    duels: string;
    duelWinsLosses: string;
    botDuels: string;
    botStreak: string;
    bosses: string;
    bossWinsFights: string;
    spins: string;
    streak: string;
    language: string;
    openSite: string;
    privacy: string;
    roleFreshHint: string;
  };
  achievements: {
    groups: {
      roulette: string;
      tower: string;
      duels: string;
      raidBoss: string;
    };
    notEarned: string;
    level: string;
    allDone: string;
    squadDone: string;
    squadTier: string;
    next: string;
    progress: string;
    summaryEarned: string;
    inspectHint: string;
    emptyTitle: string;
    emptyBody: string;
  };
  toast: {
    boughtHero: string;
    boughtFruit: string;
    equippedHero: string;
    changedSkin: string;
    ascendedHero: string;
  };
  errors: Record<ExtErrorCode, string>;
}

export const MESSAGES: Record<ExtLocale, ExtMessages> = { ru: RU, en: EN, uk: UK };

export function formatExtError(err: ExtErrorResponse, locale: ExtLocale): string {
  const dict = MESSAGES[locale];
  const tpl = dict.errors[err.code] ?? err.message;
  if (err.code === 'INSUFFICIENT_FUNDS' && err.details?.shortfall !== undefined) {
    return fill(tpl, { n: formatNumber(err.details.shortfall, locale) });
  }
  if (err.code === 'ASCEND_NEED_LEVEL' && err.details?.needLevel !== undefined) {
    return fill(tpl, { lv: err.details.needLevel });
  }
  return tpl;
}
