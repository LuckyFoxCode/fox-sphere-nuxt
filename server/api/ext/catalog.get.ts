// Публичный каталог для Twitch Extension: открытые герои, цены, статы и локализованные описания пассивок.
// Отдаётся с сервера (а не вшивается в `.zip`), чтобы менять цены и открытых героев без повторного Twitch Review.
import type { ExtCatalogHero, ExtCatalogResponse, ExtHeroPassiveInfo, ExtLocalizedText } from '../../../shared/extension';
import {
  canHeroAscend,
  getMaxHeroStats,
  getReleasedHeroes,
  HERO_ASCENSION_COSTS,
  HERO_ASCENSION_MIN_LEVEL,
  type HeroRole,
} from '../../../shared/heroes';
import { ROLE_PASSIVES, type PassiveTier } from '../../../shared/passives';
import { normalizeSiteUrl } from '../../../shared/seo';
import { FRUIT_PRICE_PER_LEVEL } from '../../../shared/tower';

const ROLES: readonly HeroRole[] = ['tank', 'assassin', 'fighter', 'mage', 'ranger'];
const TIERS: readonly PassiveTier[] = [1, 2, 3];

const localizedByTier = (
  fn: (tier: PassiveTier, locale: 'ru' | 'en' | 'uk') => string,
): Record<1 | 2 | 3, ExtLocalizedText> => {
  const out = {} as Record<1 | 2 | 3, ExtLocalizedText>;
  for (const tier of TIERS) {
    out[tier] = {
      ru: fn(tier, 'ru'),
      en: fn(tier, 'en'),
      uk: fn(tier, 'uk'),
    };
  }
  return out;
};

const buildRolePassives = (): Record<HeroRole, ExtHeroPassiveInfo> => {
  const out = {} as Record<HeroRole, ExtHeroPassiveInfo>;
  for (const role of ROLES) {
    const p = ROLE_PASSIVES[role];
    out[role] = {
      name: { ...p.name },
      combat1v1: localizedByTier(p.combat1v1),
      combatRaid: localizedByTier(p.combatRaid),
      nonCombat: { ...p.nonCombat },
      short1v1: localizedByTier(p.short1v1),
      shortRaid: localizedByTier(p.shortRaid),
      shortNonCombat: { ...p.shortNonCombat },
    };
  }
  return out;
};

const ROLE_PASSIVES_SNAPSHOT = buildRolePassives();
const MAX_STATS_SNAPSHOT = getMaxHeroStats();

export default defineEventHandler(async (event): Promise<ExtCatalogResponse> => {
  setHeader(event, 'cache-control', 'public, max-age=15');
  const releases = await getHeroReleases();
  const heroes: ExtCatalogHero[] = getReleasedHeroes(releases).map((hero) => ({
    id: hero.id,
    name: hero.name,
    role: hero.role,
    access: hero.access,
    price: hero.price,
    maxLevel: hero.maxLevel,
    baseStats: { ...hero.baseStats },
    growth: { ...hero.growth },
    evolutions: hero.evolutions ? hero.evolutions.map((evo) => ({ ...evo })) : [],
    canAscend: canHeroAscend(hero),
    ...(hero.ascensionMultipliers ? { ascensionMultipliers: hero.ascensionMultipliers } : {}),
    hasPortrait: Boolean(hero.portrait),
  }));

  return {
    heroes,
    maxStats: MAX_STATS_SNAPSHOT,
    fruitPricePerLevel: FRUIT_PRICE_PER_LEVEL,
    ascensionMinLevel: HERO_ASCENSION_MIN_LEVEL,
    ascensionCosts: { ...HERO_ASCENSION_COSTS },
    rolePassives: ROLE_PASSIVES_SNAPSHOT,
    siteUrl: normalizeSiteUrl(process.env.SITE_URL),
  };
});
