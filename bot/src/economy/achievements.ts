// Счётчики ачивок зрителя (shared/achievements.ts). Ничего не хранится отдельно: спины и пиво лежат в
// Viewer, стрик в WatchStreak, а призы рулетки считаются по CoinHistory.
import type { Viewer } from '../../../generated/prisma/client';
import {
  ACHIEVEMENT_COIN_RECORDS,
  bossCounters,
  duelCounters,
  newAchievements,
  towerCounters,
  type AchievementCounters,
  type BossCounterFields,
  type DuelCounterFields,
  type UnlockedAchievement,
} from '../../../shared/achievements';
import { prisma } from '../core/db';
import { emitEvent } from '../core/socket';

export const loadAchievementCounters = async (
  viewer: Pick<Viewer, 'id' | 'spinsCount' | 'goldenBeers' | 'towerBest' | 'towerHelps'> & DuelCounterFields & BossCounterFields,
): Promise<AchievementCounters> => {
  const count = (record: keyof typeof ACHIEVEMENT_COIN_RECORDS) =>
    prisma.coinHistory.count({ where: { viewerId: viewer.id, ...ACHIEVEMENT_COIN_RECORDS[record] } });
  const [jackpots, prize500, prize1000, streak, heroes] = await Promise.all([
    count('jackpots'),
    count('prize500'),
    count('prize1000'),
    prisma.watchStreak.aggregate({ where: { viewerId: viewer.id }, _max: { streakValue: true } }),
    prisma.viewerHero.findMany({ where: { viewerId: viewer.id }, select: { level: true, towerFloor: true } }),
  ]);
  return {
    spins: viewer.spinsCount,
    jackpots,
    prize500,
    prize1000,
    bestStreak: streak._max.streakValue ?? 0,
    goldenBeers: viewer.goldenBeers,
    ...towerCounters(viewer.towerBest, heroes, viewer.towerHelps),
    ...duelCounters(viewer),
    ...bossCounters(viewer),
  };
};

const countersOf = async (viewerId: number): Promise<AchievementCounters> =>
  loadAchievementCounters(
    await prisma.viewer.findUniqueOrThrow({
      where: { id: viewerId },
      select: {
        id: true,
        spinsCount: true,
        goldenBeers: true,
        towerBest: true,
        towerHelps: true,
        duelWins: true,
        botWins: true,
        botBestStreak: true,
        duelStrongerWins: true,
        duelsPlayed: true,
        bossFights: true,
        bossWins: true,
        bossFirstBloods: true,
        bossLastHits: true,
        bossMvps: true,
        bossSummons: true,
        bossCrits: true,
        bossSmallWins: true,
      },
    }),
  );

type Who = { viewerId: number; twitchId: string; username: string };

/**
 * Снимок счётчиков до действия; вернувшаяся функция после него отдаёт открывшиеся ступени, ничего не показывая.
 * Сбой здесь не должен ломать само действие (спин, бой, фрукт), поэтому обе половины ловят свои ошибки;
 * без снимка «после» возвращает пустой список.
 */
export const collectAchievements = async ({ viewerId, username }: Who): Promise<() => Promise<UnlockedAchievement[]>> => {
  let before: AchievementCounters;
  try {
    before = await countersOf(viewerId);
  } catch (error) {
    console.error(`[achievements] снимок до действия для ${username} не снят:`, error);
    return async () => [];
  }
  return async () => {
    try {
      return newAchievements(before, await countersOf(viewerId));
    } catch (error) {
      console.error(`[achievements] проверка ачивок ${username} упала:`, error);
      return [];
    }
  };
};

export const showAchievement = (who: Pick<Who, 'twitchId' | 'username'>, unlocked: UnlockedAchievement): void => {
  console.log(`[achievements] ${who.username}: ${unlocked.category} ступень ${unlocked.level}`);
  emitEvent('achievement:unlocked', { userId: who.twitchId, username: who.username, ...unlocked });
};

/**
 * Алерт «ачивка получена»: снимок счётчиков до действия, а вернувшаяся функция после него сверяет ступени и шлёт
 * `achievement:unlocked` на каждую новую.
 */
export const watchAchievements = async (who: Who): Promise<() => Promise<void>> => {
  const collect = await collectAchievements(who);
  return async () => {
    for (const unlocked of await collect()) showAchievement(who, unlocked);
  };
};
