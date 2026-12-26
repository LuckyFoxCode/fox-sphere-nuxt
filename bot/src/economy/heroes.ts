// Герои зрителей: активный герой для оверлея, покупка, смена, проверка ролей и выбор скина эволюции.
import {
  BOT_DEFAULT_HERO_ID,
  canAccessHero,
  canHeroAscend,
  DEFAULT_HERO_ID,
  getHeroById,
  HERO_ASCENSION_MAX,
  HERO_ASCENSION_MIN_LEVEL,
  isRoleGrantedHero,
  nextAscensionCost,
  normalizeAscension,
  parseHeroReleasesJson,
  resolveHeroSkinKey,
  type HeroAccessContext,
  type HeroDefinition,
  type HeroReleaseOverrides,
} from '../../../shared/heroes';
import { fruitPrice } from '../../../shared/tower';
import { prisma } from '../core/db';

export type ActiveHeroState = {
  heroId: string;
  level: number;
  skinTier: number | null;
  ascension: number;
  skin: string;
};

type CachedHero = {
  heroId: string;
  level: number;
  skinTier: number | null;
  ascension: number;
};

// viewerId -> запись активного героя в БД. Каждое сообщение зрителя спрашивает героя,
// а базу трогаем только на первом; смена (`!use`), фрукт и скин обновляют кэш сами.
const activeCache = new Map<number, CachedHero>();

export const invalidateActiveHeroCache = (viewerId: number): void => {
  activeCache.delete(viewerId);
};

const toState = (entry: CachedHero): ActiveHeroState => ({
  ...entry,
  skin: resolveHeroSkinKey(entry.heroId, entry.level, entry.skinTier),
});

const loadRawActiveHero = async (viewerId: number, ctx?: HeroAccessContext): Promise<CachedHero> => {
  const cached = activeCache.get(viewerId);
  if (cached) return cached;

  const active = await prisma.viewerHero.findFirst({ where: { viewerId, isActive: true } });
  if (active) {
    const entry: CachedHero = {
      heroId: active.heroId,
      level: active.level,
      skinTier: active.skinTier,
      ascension: active.ascension,
    };
    activeCache.set(viewerId, entry);
    return entry;
  }

  const initialHeroId = ctx?.isBot ? BOT_DEFAULT_HERO_ID : DEFAULT_HERO_ID;
  const created = await prisma.viewerHero.upsert({
    where: { viewerId_heroId: { viewerId, heroId: initialHeroId } },
    create: { viewerId, heroId: initialHeroId, isActive: true },
    update: { isActive: true },
  });
  const entry: CachedHero = {
    heroId: created.heroId,
    level: created.level,
    skinTier: created.skinTier,
    ascension: created.ascension,
  };
  activeCache.set(viewerId, entry);
  return entry;
};

// Активный герой зрителя с учётом текущей подписки/роли: если подписка или модерка истекли,
// запись в БД не трогаем (прогресс сохранён), но на оверлее и в играх откатываемся на базового героя.
export const getActiveHero = async (viewerId: number, ctx?: HeroAccessContext): Promise<ActiveHeroState> => {
  const entry = await loadRawActiveHero(viewerId, ctx);
  if (ctx) {
    const def = getHeroById(entry.heroId);
    if (!canAccessHero(def, ctx)) {
      const fallback = await prisma.viewerHero.upsert({
        where: { viewerId_heroId: { viewerId, heroId: DEFAULT_HERO_ID } },
        create: { viewerId, heroId: DEFAULT_HERO_ID, isActive: false },
        update: {},
      });
      return toState({
        heroId: fallback.heroId,
        level: fallback.level,
        skinTier: fallback.skinTier,
        ascension: fallback.ascension,
      });
    }
  }
  return toState(entry);
};

// Короткая обёртка для мест, которым нужен только id активного героя
export const getActiveHeroId = async (viewerId: number, ctx?: HeroAccessContext): Promise<string> =>
  (await getActiveHero(viewerId, ctx)).heroId;

export type BuyHeroResult =
  | { status: 'already-owned' }
  | { status: 'insufficient-funds'; coins: number; shortfall: number }
  | { status: 'bought'; coinsAfter: number };

// Покупка одной транзакцией: списание с условием «хватает монет» (баланс мог измениться между
// сообщением и записью), герой в коллекцию и строка в журнале монет.
export const buyHero = (viewerId: number, hero: HeroDefinition): Promise<BuyHeroResult> =>
  prisma.$transaction(async (tx): Promise<BuyHeroResult> => {
    const owned = await tx.viewerHero.findUnique({
      where: { viewerId_heroId: { viewerId, heroId: hero.id } },
    });
    if (owned) return { status: 'already-owned' };

    if (hero.price > 0) {
      const debited = await tx.viewer.updateMany({
        where: { id: viewerId, coins: { gte: hero.price } },
        data: { coins: { decrement: hero.price } },
      });
      if (debited.count === 0) {
        const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
        return {
          status: 'insufficient-funds',
          coins: viewer.coins,
          shortfall: hero.price - viewer.coins,
        };
      }
      await tx.coinHistory.create({
        data: { viewerId, amount: -hero.price, reason: 'HERO_PURCHASE', details: `Hero: ${hero.id}` },
      });
    }

    await tx.viewerHero.create({ data: { viewerId, heroId: hero.id } });
    const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
    return { status: 'bought', coinsAfter: viewer.coins };
  });

export type BuyFruitResult =
  | { status: 'max-level' }
  | { status: 'insufficient-funds'; price: number; coins: number; shortfall: number }
  | { status: 'eaten'; level: number; price: number; coinsAfter: number; skin: string };

// Фрукт роста: +1 уровень активному герою. Цена от текущего уровня, опыт внутри уровня не трогаем.
// Списание, уровень и журнал - одной транзакцией, баланс проверяется условием в самом списании.
export const buyFruit = async (viewerId: number, heroId: string): Promise<BuyFruitResult> => {
  const result = await prisma.$transaction(async (tx): Promise<BuyFruitResult> => {
    const row = await tx.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId, heroId } } });
    if (row.level >= getHeroById(heroId).maxLevel) return { status: 'max-level' };

    const price = fruitPrice(row.level);
    const debited = await tx.viewer.updateMany({
      where: { id: viewerId, coins: { gte: price } },
      data: { coins: { decrement: price } },
    });
    if (debited.count === 0) {
      const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
      return { status: 'insufficient-funds', price, coins: viewer.coins, shortfall: price - viewer.coins };
    }
    const nextLevel = row.level + 1;
    await tx.coinHistory.create({
      data: { viewerId, amount: -price, reason: 'FRUIT_PURCHASE', details: `Fruit: ${heroId} ${row.level} -> ${nextLevel}` },
    });
    await tx.viewerHero.update({ where: { id: row.id }, data: { level: nextLevel } });
    const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
    return {
      status: 'eaten',
      level: nextLevel,
      price,
      coinsAfter: viewer.coins,
      skin: resolveHeroSkinKey(heroId, nextLevel, row.skinTier),
    };
  });
  if (result.status === 'eaten') {
    const cached = activeCache.get(viewerId);
    if (cached && cached.heroId === heroId) cached.level = result.level;
  }
  return result;
};

export type EquipHeroResult =
  | { status: 'equipped'; skin: string }
  | { status: 'not-owned' }
  | { status: 'already-active' }
  | { status: 'access-denied' };

// Надеть героя: проверяем права доступа; сабские/ролевые герои и герои для стримера создаются в коллекции сами
// (или восстанавливаются с сохранённым уровнем и прогрессом башни).
export const equipHero = async (
  viewerId: number,
  heroId: string,
  ctx?: HeroAccessContext,
): Promise<EquipHeroResult> => {
  const def = getHeroById(heroId);
  if (ctx && !canAccessHero(def, ctx)) return { status: 'access-denied' };

  const autoGrant = Boolean(ctx?.isBroadcaster || isRoleGrantedHero(def));

  const txResult = await prisma.$transaction(
    async (tx): Promise<{ result: EquipHeroResult; cached?: CachedHero }> => {
      let owned = await tx.viewerHero.findUnique({ where: { viewerId_heroId: { viewerId, heroId } } });
      if (!owned) {
        if (!autoGrant) return { result: { status: 'not-owned' } };
        owned = await tx.viewerHero.create({ data: { viewerId, heroId } });
      }
      if (owned.isActive) return { result: { status: 'already-active' } };

      await tx.viewerHero.updateMany({ where: { viewerId, isActive: true }, data: { isActive: false } });
      await tx.viewerHero.update({ where: { id: owned.id }, data: { isActive: true } });
      const cached: CachedHero = {
        heroId: owned.heroId,
        level: owned.level,
        skinTier: owned.skinTier,
        ascension: owned.ascension,
      };
      return {
        result: { status: 'equipped', skin: resolveHeroSkinKey(owned.heroId, owned.level, owned.skinTier) },
        cached,
      };
    },
  );
  if (txResult.cached) activeCache.set(viewerId, txResult.cached);
  return txResult.result;
};

export type SetSkinResult =
  | { status: 'changed'; skin: string; tier: number | null }
  | { status: 'no-evolutions' }
  | { status: 'locked'; needLevel: number; currentLevel: number };

// Переключить скин эволюции активного героя (1, 15, 50 или null для авто)
export const setHeroSkin = async (
  viewerId: number,
  heroId: string,
  skinTier: number | null,
): Promise<SetSkinResult> => {
  const def = getHeroById(heroId);
  if (!def.evolutions?.length) return { status: 'no-evolutions' };

  const row = await prisma.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId, heroId } } });
  if (skinTier !== null && skinTier > 1 && row.level < skinTier) {
    return { status: 'locked', needLevel: skinTier, currentLevel: row.level };
  }

  await prisma.viewerHero.update({ where: { id: row.id }, data: { skinTier } });
  const cached = activeCache.get(viewerId);
  if (cached && cached.heroId === heroId) cached.skinTier = skinTier;

  return {
    status: 'changed',
    tier: skinTier,
    skin: resolveHeroSkinKey(heroId, row.level, skinTier),
  };
};

export type AscendHeroResult =
  | { status: 'not-eligible' }
  | { status: 'need-level'; needLevel: number; currentLevel: number }
  | { status: 'max-ascension' }
  | { status: 'insufficient-funds'; nextAscension: 1 | 2; price: number; coins: number; shortfall: number }
  | { status: 'ascended'; ascension: 1 | 2; price: number; coinsAfter: number };

// Возвышение базового героя на Lv 50: ★ за 1500 монет (редкий уровень + пассивка II), ★★ за 2000 монет (эпический + пассивка III).
export const ascendHero = async (viewerId: number, heroId: string): Promise<AscendHeroResult> => {
  const def = getHeroById(heroId);
  if (!canHeroAscend(def)) return { status: 'not-eligible' };

  const result = await prisma.$transaction(async (tx): Promise<AscendHeroResult> => {
    const row = await tx.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId, heroId } } });
    if (row.level < HERO_ASCENSION_MIN_LEVEL) {
      return { status: 'need-level', needLevel: HERO_ASCENSION_MIN_LEVEL, currentLevel: row.level };
    }
    const current = normalizeAscension(row.ascension);
    const price = nextAscensionCost(current);
    if (current >= HERO_ASCENSION_MAX || price === null) {
      return { status: 'max-ascension' };
    }

    const nextAscension = (current + 1) as 1 | 2;
    const debited = await tx.viewer.updateMany({
      where: { id: viewerId, coins: { gte: price } },
      data: { coins: { decrement: price } },
    });
    if (debited.count === 0) {
      const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
      return {
        status: 'insufficient-funds',
        nextAscension,
        price,
        coins: viewer.coins,
        shortfall: price - viewer.coins,
      };
    }

    await tx.coinHistory.create({
      data: { viewerId, amount: -price, reason: 'HERO_ASCENSION', details: `Ascend: ${heroId} -> ${nextAscension}` },
    });
    await tx.viewerHero.update({ where: { id: row.id }, data: { ascension: nextAscension } });
    const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
    return {
      status: 'ascended',
      ascension: nextAscension,
      price,
      coinsAfter: viewer.coins,
    };
  });

  if (result.status === 'ascended') {
    const cached = activeCache.get(viewerId);
    if (cached && cached.heroId === heroId) cached.ascension = result.ascension;
  }
  return result;
};

// Переопределения открытых героев из админки (кэш 5 с: правка в админке подхватывается почти мгновенно)
const RELEASES_CACHE_MS = 5000;
let releasesCache: { data: HeroReleaseOverrides; expiresAt: number } | null = null;

export const getHeroReleases = async (): Promise<HeroReleaseOverrides> => {
  const now = Date.now();
  if (releasesCache && now < releasesCache.expiresAt) return releasesCache.data;
  const row = await prisma.systemState.findUnique({ where: { id: 1 }, select: { releasedHeroes: true } });
  const data = parseHeroReleasesJson(row?.releasedHeroes);
  releasesCache = { data, expiresAt: now + RELEASES_CACHE_MS };
  return data;
};

// Купленные герои зрителя для окна магазина (бесплатный выдаётся при первом сообщении)
export const listOwnedHeroIds = async (viewerId: number): Promise<string[]> => {
  const rows = await prisma.viewerHero.findMany({ where: { viewerId }, select: { heroId: true } });
  return rows.map((row) => row.heroId);
};
