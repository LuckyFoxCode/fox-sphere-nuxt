import { pickProfileBadges, resolveAchievements } from '../../../shared/achievements';
import { duelTitleOf } from '../../../shared/duel';
import { isTowerConqueror } from '../../../shared/tower';
import type { ProfileShowPayload } from '../../../shared/events';
import { getLevelRange } from '../../../shared/xp';
import type { Viewer } from '../../../generated/prisma/client';
import { loadAchievementCounters } from '../economy/achievements';
import { prisma } from '../core/db';
import { getActiveHero } from '../economy/heroes';
import type { ChatRoles } from '../economy/viewers';

// Карточка профиля для оверлея. Её строят `!profile` и награда «Check My Stats»: одна карточка, один код
export const buildProfilePayload = async (
  viewer: Viewer,
  who: { displayName: string; color: string; roles: ChatRoles },
): Promise<ProfileShowPayload> => {
  const { startXp, maxXp } = getLevelRange(viewer.lvl);
  const [counters, activeHero] = await Promise.all([
    loadAchievementCounters(viewer),
    getActiveHero(viewer.id, {
      isBroadcaster: who.roles.isBroadcaster,
      isSubscriber: who.roles.isSubscriber,
      isMod: who.roles.isMod,
    }),
  ]);
  const hero = await prisma.viewerHero.findUnique({ where: { viewerId_heroId: { viewerId: viewer.id, heroId: activeHero.heroId } } });
  const earned = resolveAchievements(counters);
  return {
    userId: viewer.twitchId,
    username: viewer.username,
    displayName: who.displayName,
    color: who.color,
    lvl: viewer.lvl,
    xp: viewer.xp,
    startXp,
    maxXp,
    coins: viewer.coins,
    heroId: activeHero.heroId,
    heroLevel: hero?.level ?? activeHero.level,
    heroSkin: activeHero.skin,
    heroAscension: hero?.ascension ?? activeHero.ascension,
    heroXp: hero?.xp ?? 0,
    bestStreak: counters.bestStreak > 0 ? counters.bestStreak : null,
    goldenBeers: viewer.goldenBeers,
    isBroadcaster: who.roles.isBroadcaster,
    isMod: who.roles.isMod,
    isFounder: viewer.isFounder,
    isSubscriber: who.roles.isSubscriber,
    isVip: who.roles.isVip,
    // Как в чате: VIP из базы и из лотереи — один и тот же «постоянный» VIP
    isPermanentVip: viewer.isPermanentVip || viewer.isLuckyVip,
    isLuckyVip: viewer.isLuckyVip,
    isFollower: who.roles.isFollower,
    badges: pickProfileBadges(earned),
    earned: earned.length,
    duel: { title: duelTitleOf(earned), wins: counters.duelWins, botBestStreak: counters.botBestStreak },
    towerConqueror: isTowerConqueror(viewer.towerBest),
  };
};
