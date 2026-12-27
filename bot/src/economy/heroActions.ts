// Общий сервис действий с героями: переиспользуется и в чат-командах (`bot/src/commands/hero.ts`),
// и во внутреннем API расширения (`/internal/ext/hero`). Вся обвязка (проверки доступа, ачивки,
// события Socket.io `hero:level-up` / `hero:changed` и логи) живёт в одном месте.
import type {
  ExtAscendHeroResponse,
  ExtBotActionRequest,
  ExtBotActionResult,
  ExtBuyFruitResponse,
  ExtBuyHeroResponse,
  ExtErrorCode,
  ExtErrorDetails,
  ExtUseHeroResponse,
  ExtUseSkinResponse,
} from '../../../shared/extension';
import {
  ascensionStars,
  canAccessHero,
  getHeroById,
  isHeroReleased,
  isKnownHeroId,
  isRoleGrantedHero,
  type HeroAccessContext,
  type HeroDefinition,
} from '../../../shared/heroes';
import { config } from '../core/config';
import { prisma } from '../core/db';
import { emitEvent } from '../core/socket';
import { watchAchievements } from './achievements';
import {
  ascendHero,
  buyFruit,
  buyHero,
  equipHero,
  getActiveHero,
  getHeroReleases,
  listOwnedHeroIds,
  setHeroSkin,
  type AscendHeroResult,
  type BuyFruitResult,
  type BuyHeroResult,
  type EquipHeroResult,
  type SetSkinResult,
} from './heroes';

export type HeroActionActor = {
  viewerId: number;
  twitchId: string;
  displayName: string;
  access: HeroAccessContext;
};

export type PerformBuyHeroResult =
  | { status: 'unknown-hero' }
  | { status: 'not-released' }
  | { status: 'role-only'; hero: HeroDefinition; requiredRole: 'sub' | 'mod' | 'supermod' }
  | ({ hero: HeroDefinition } & BuyHeroResult);

export const performBuyHero = async (
  actor: HeroActionActor,
  heroId: string,
): Promise<PerformBuyHeroResult> => {
  if (!isKnownHeroId(heroId)) return { status: 'unknown-hero' };
  const hero = getHeroById(heroId);
  const releases = await getHeroReleases();
  if (!isHeroReleased(hero, releases) && !actor.access.isBroadcaster) {
    return { status: 'not-released' };
  }
  if (isRoleGrantedHero(hero)) {
    return { status: 'role-only', hero, requiredRole: hero.access as 'sub' | 'mod' | 'supermod' };
  }
  const result = await buyHero(actor.viewerId, hero);
  if (result.status === 'bought') {
    console.log(`[hero] ${actor.displayName}: купил ${hero.id} за ${hero.price}`);
  }
  return { ...result, hero };
};

export type PerformBuyFruitResult =
  | { status: 'unknown-hero' }
  | { status: 'not-owned'; hero: HeroDefinition }
  | { status: 'access-denied'; hero: HeroDefinition; requiredRole: 'sub' | 'mod' | 'supermod' }
  | ({ hero: HeroDefinition } & BuyFruitResult);

const resolveOwnedTargetHero = async (
  actor: HeroActionActor,
  heroId?: string,
): Promise<
  | { ok: true; hero: HeroDefinition; isActive: boolean; activeSkin: string }
  | { ok: false; status: 'unknown-hero' }
  | { ok: false; status: 'not-owned'; hero: HeroDefinition }
  | { ok: false; status: 'access-denied'; hero: HeroDefinition; requiredRole: 'sub' | 'mod' | 'supermod' }
> => {
  const active = await getActiveHero(actor.viewerId, actor.access);
  if (!heroId || heroId === active.heroId) {
    return { ok: true, hero: getHeroById(active.heroId), isActive: true, activeSkin: active.skin };
  }
  if (!isKnownHeroId(heroId)) return { ok: false, status: 'unknown-hero' };
  const hero = getHeroById(heroId);
  if (!canAccessHero(hero, actor.access)) {
    return { ok: false, status: 'access-denied', hero, requiredRole: hero.access as 'sub' | 'mod' | 'supermod' };
  }
  const owned = await prisma.viewerHero.findUnique({
    where: { viewerId_heroId: { viewerId: actor.viewerId, heroId } },
    select: { id: true },
  });
  if (!owned) return { ok: false, status: 'not-owned', hero };
  return { ok: true, hero, isActive: false, activeSkin: active.skin };
};

export const performBuyFruit = async (
  actor: HeroActionActor,
  heroId?: string,
): Promise<PerformBuyFruitResult> => {
  const target = await resolveOwnedTargetHero(actor, heroId);
  if (!target.ok) return target;

  const checkAchievements = await watchAchievements({
    viewerId: actor.viewerId,
    twitchId: actor.twitchId,
    username: actor.displayName,
  });
  const fruit = await buyFruit(actor.viewerId, target.hero.id);
  if (fruit.status === 'eaten') {
    emitEvent('hero:level-up', {
      userId: actor.twitchId,
      username: actor.displayName,
      heroId: target.hero.id,
      fromLevel: fruit.level - 1,
      newLevel: fruit.level,
    });
    // Если уровень открыл новую стадию эволюции у активного героя — сразу обновляем спрайт на полосе
    if (target.isActive && fruit.skin !== target.activeSkin) {
      emitEvent('hero:changed', { userId: actor.twitchId, heroId: target.hero.id, skin: fruit.skin });
    }
    await checkAchievements();
    console.log(`[hero] ${actor.displayName}: фрукт ${target.hero.id} -> ${fruit.level} за ${fruit.price}`);
  }
  return { ...fruit, hero: target.hero };
};

export type PerformEquipHeroResult =
  | { status: 'unknown-hero' }
  | { status: 'not-released' }
  | ({ hero: HeroDefinition } & EquipHeroResult);

export const performEquipHero = async (
  actor: HeroActionActor,
  heroId: string,
): Promise<PerformEquipHeroResult> => {
  if (!isKnownHeroId(heroId)) return { status: 'unknown-hero' };
  const hero = getHeroById(heroId);
  const releases = await getHeroReleases();
  // Скрытых героев нельзя «подсмотреть» перебором, если это не стример и героя нет в коллекции зрителя
  if (!isHeroReleased(hero, releases) && !actor.access.isBroadcaster) {
    const owned = await listOwnedHeroIds(actor.viewerId);
    if (!owned.includes(hero.id)) return { status: 'not-released' };
  }

  const result = await equipHero(actor.viewerId, hero.id, actor.access);
  if (result.status === 'equipped') {
    console.log(`[hero] ${actor.displayName}: надел ${hero.id} (${result.skin})`);
    emitEvent('hero:changed', { userId: actor.twitchId, heroId: hero.id, skin: result.skin });
  }
  return { ...result, hero };
};

export type PerformSetSkinResult =
  | { status: 'unknown-hero' }
  | { status: 'not-owned'; hero: HeroDefinition }
  | { status: 'access-denied'; hero: HeroDefinition; requiredRole: 'sub' | 'mod' | 'supermod' }
  | { status: 'invalid-tier'; hero: HeroDefinition }
  | ({ hero: HeroDefinition } & SetSkinResult);

export const performSetHeroSkin = async (
  actor: HeroActionActor,
  skinTier: number | null,
  heroId?: string,
): Promise<PerformSetSkinResult> => {
  const target = await resolveOwnedTargetHero(actor, heroId);
  if (!target.ok) return target;

  if (!target.hero.evolutions?.length) return { status: 'no-evolutions', hero: target.hero };
  const allowedTiers = [1, ...target.hero.evolutions.map((evo) => evo.minLevel)];
  if (skinTier !== null && !allowedTiers.includes(skinTier)) {
    return { status: 'invalid-tier', hero: target.hero };
  }

  const result = await setHeroSkin(actor.viewerId, target.hero.id, skinTier);
  if (result.status === 'changed' && target.isActive) {
    emitEvent('hero:changed', { userId: actor.twitchId, heroId: target.hero.id, skin: result.skin });
  }
  return { ...result, hero: target.hero };
};

export type PerformAscendHeroResult =
  | { status: 'unknown-hero' }
  | { status: 'not-owned'; hero: HeroDefinition }
  | { status: 'access-denied'; hero: HeroDefinition; requiredRole: 'sub' | 'mod' | 'supermod' }
  | ({ hero: HeroDefinition } & AscendHeroResult);

export const performAscendHero = async (
  actor: HeroActionActor,
  heroId?: string,
): Promise<PerformAscendHeroResult> => {
  const target = await resolveOwnedTargetHero(actor, heroId);
  if (!target.ok) return target;

  const result = await ascendHero(actor.viewerId, target.hero.id);
  if (result.status === 'ascended') {
    const stars = ascensionStars(result.ascension);
    console.log(`[hero] ${actor.displayName}: возвышение ${target.hero.id} -> ${stars} за ${result.price}`);
  }
  return { ...result, hero: target.hero };
};

const fail = (
  status: number,
  code: ExtErrorCode,
  message: string,
  details?: ExtErrorDetails,
): { ok: false; status: number; error: { code: ExtErrorCode; message: string; details?: ExtErrorDetails } } => ({
  ok: false,
  status,
  error: details ? { code, message, details } : { code, message },
});

// Точка входа для внутреннего API расширения (`/internal/ext/hero`).
// Возвращает структурированный результат с кодом ошибки для перевода в UI расширения.
export const runExtHeroAction = async (
  request: ExtBotActionRequest,
): Promise<
  ExtBotActionResult<
    | ExtBuyHeroResponse
    | ExtBuyFruitResponse
    | ExtUseHeroResponse
    | ExtUseSkinResponse
    | ExtAscendHeroResponse
  >
> => {
  const viewer = await prisma.viewer.findUnique({
    where: { twitchId: request.twitchId },
    select: { id: true, twitchId: true, username: true, isSubscriber: true, isMod: true },
  });
  if (!viewer) {
    return fail(404, 'VIEWER_NOT_FOUND', 'Write any message in chat first to create your profile.');
  }

  const actor: HeroActionActor = {
    viewerId: viewer.id,
    twitchId: viewer.twitchId,
    displayName: viewer.username,
    access: {
      isBroadcaster: request.isBroadcaster || (config.streamerId !== '' && viewer.twitchId === config.streamerId),
      isSubscriber: viewer.isSubscriber,
      isMod: viewer.isMod,
      isBot: config.botId !== '' && viewer.twitchId === config.botId,
    },
  };

  switch (request.action) {
    case 'buy-hero': {
      const res = await performBuyHero(actor, request.heroId);
      if (res.status === 'unknown-hero') return fail(404, 'UNKNOWN_HERO', 'Hero not found.');
      if (res.status === 'not-released') return fail(403, 'HERO_NOT_RELEASED', 'Hero is not available yet.');
      if (res.status === 'role-only') {
        return fail(403, 'ROLE_ONLY_HERO', 'This hero is granted by channel role.', { requiredRole: res.requiredRole });
      }
      if (res.status === 'already-owned') return fail(409, 'ALREADY_OWNED', 'Hero is already owned.');
      if (res.status === 'insufficient-funds') {
        return fail(409, 'INSUFFICIENT_FUNDS', 'Not enough coins.', {
          coins: res.coins,
          price: res.hero.price,
          shortfall: res.shortfall,
        });
      }
      return { ok: true, heroId: res.hero.id, price: res.hero.price, coinsAfter: res.coinsAfter };
    }

    case 'buy-fruit': {
      const res = await performBuyFruit(actor, request.heroId);
      if (res.status === 'unknown-hero') return fail(404, 'UNKNOWN_HERO', 'Hero not found.');
      if (res.status === 'not-owned') return fail(403, 'NOT_OWNED', 'Hero is not owned.');
      if (res.status === 'access-denied') {
        return fail(403, 'ACCESS_DENIED', 'Hero requires an active channel role.', { requiredRole: res.requiredRole });
      }
      if (res.status === 'max-level') return fail(409, 'MAX_LEVEL', 'Hero is already at max level.');
      if (res.status === 'insufficient-funds') {
        return fail(409, 'INSUFFICIENT_FUNDS', 'Not enough coins for a fruit.', {
          coins: res.coins,
          price: res.price,
          shortfall: res.shortfall,
        });
      }
      return {
        ok: true,
        heroId: res.hero.id,
        level: res.level,
        price: res.price,
        coinsAfter: res.coinsAfter,
        skin: res.skin,
      };
    }

    case 'use-hero': {
      const res = await performEquipHero(actor, request.heroId);
      if (res.status === 'unknown-hero') return fail(404, 'UNKNOWN_HERO', 'Hero not found.');
      if (res.status === 'not-released') return fail(403, 'HERO_NOT_RELEASED', 'Hero is not available yet.');
      if (res.status === 'access-denied') {
        return fail(403, 'ACCESS_DENIED', 'Hero requires an active channel role.', {
          requiredRole: res.hero.access as 'sub' | 'mod' | 'supermod',
        });
      }
      if (res.status === 'not-owned') return fail(403, 'NOT_OWNED', 'Hero is not owned.');
      if (res.status === 'already-active') return fail(409, 'ALREADY_ACTIVE', 'Hero is already equipped.');
      return { ok: true, heroId: res.hero.id, skin: res.skin };
    }

    case 'use-skin': {
      const res = await performSetHeroSkin(actor, request.skinTier, request.heroId);
      if (res.status === 'unknown-hero') return fail(404, 'UNKNOWN_HERO', 'Hero not found.');
      if (res.status === 'not-owned') return fail(403, 'NOT_OWNED', 'Hero is not owned.');
      if (res.status === 'access-denied') {
        return fail(403, 'ACCESS_DENIED', 'Hero requires an active channel role.', { requiredRole: res.requiredRole });
      }
      if (res.status === 'no-evolutions') return fail(409, 'NO_EVOLUTIONS', 'This hero has no evolution skins.');
      if (res.status === 'invalid-tier') return fail(400, 'INVALID_SKIN_TIER', 'Invalid skin tier.');
      if (res.status === 'locked') {
        return fail(409, 'SKIN_LOCKED', 'Skin tier is locked by hero level.', {
          needLevel: res.needLevel,
          currentLevel: res.currentLevel,
        });
      }
      return { ok: true, heroId: res.hero.id, skin: res.skin, skinTier: res.tier };
    }

    case 'ascend-hero': {
      const res = await performAscendHero(actor, request.heroId);
      if (res.status === 'unknown-hero') return fail(404, 'UNKNOWN_HERO', 'Hero not found.');
      if (res.status === 'not-owned') return fail(403, 'NOT_OWNED', 'Hero is not owned.');
      if (res.status === 'access-denied') {
        return fail(403, 'ACCESS_DENIED', 'Hero requires an active channel role.', { requiredRole: res.requiredRole });
      }
      if (res.status === 'not-eligible') return fail(409, 'ASCEND_NOT_ELIGIBLE', 'This hero cannot ascend.');
      if (res.status === 'need-level') {
        return fail(409, 'ASCEND_NEED_LEVEL', 'Hero level is too low to ascend.', {
          needLevel: res.needLevel,
          currentLevel: res.currentLevel,
        });
      }
      if (res.status === 'max-ascension') return fail(409, 'ASCEND_MAX', 'Hero is already at max ascension.');
      if (res.status === 'insufficient-funds') {
        return fail(409, 'INSUFFICIENT_FUNDS', 'Not enough coins to ascend.', {
          coins: res.coins,
          price: res.price,
          shortfall: res.shortfall,
          nextAscension: res.nextAscension,
        });
      }
      return {
        ok: true,
        heroId: res.hero.id,
        ascension: res.ascension,
        price: res.price,
        coinsAfter: res.coinsAfter,
      };
    }
  }
};
