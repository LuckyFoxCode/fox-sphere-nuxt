// Зрители для публичных страниц сайта. Всё, что уходит наружу, собирается по списку полей (shared/viewerSite.ts);
// скрытый зритель отсюда не отдаётся ни списком, ни профилем.
import { ACHIEVEMENT_COIN_RECORDS, bossCounters, duelCounters, towerCounters } from '../../shared/achievements';
import { HEROES } from '../../shared/heroes';
import { toPublicViewer, type PublicViewerProfile } from '../../shared/viewerSite';

export type ViewerIndexItem = { id: number; username: string; hideProfile: boolean };

// Индекс «ник → зритель» на полминуты: профиль ищется по нику из адреса, а не по номеру в базе
export const viewerIndex = (): Promise<ViewerIndexItem[]> =>
  memo('viewer-index', 30_000, () =>
    prisma.viewer.findMany({ select: { id: true, username: true, hideProfile: true } }),
  );

export const forgetViewers = (): void => forgetMemo('viewer-');

export const publicProfile = async (viewerId: number): Promise<PublicViewerProfile | null> => {
  const viewer = await prisma.viewer.findUnique({
    where: { id: viewerId },
    include: {
      heroes: { orderBy: { createdAt: 'asc' } },
      // Для счётчиков ачивок нужны только причина и сумма
      coinHistory: { select: { reason: true, amount: true } },
      watchStreaks: { orderBy: [{ createdAt: 'desc' }, { streakValue: 'desc' }] },
    },
  });
  if (!viewer) return null;

  const count = (key: keyof typeof ACHIEVEMENT_COIN_RECORDS) => {
    const filter: { reason: string; amount?: number } = ACHIEVEMENT_COIN_RECORDS[key];
    return viewer.coinHistory.filter(
      (record) => record.reason === filter.reason && (filter.amount === undefined || record.amount === filter.amount),
    ).length;
  };

  return {
    viewer: toPublicViewer(viewer, process.env.TWITCH_USER_ID, process.env.TWITCH_BOT_ID),
    avatar: await avatarFor(viewer.twitchId),
    createdAt: viewer.createdAt.toISOString(),
    lastXpAt: viewer.lastXpAt.getTime() > 0 ? viewer.lastXpAt.toISOString() : null,
    spinsCount: viewer.spinsCount,
    totalWin: viewer.totalWin,
    totalLoss: viewer.totalLoss,
    goldenBeers: viewer.goldenBeers,
    xpThisWeek: viewer.xpThisWeek,
    counters: {
      spins: viewer.spinsCount,
      jackpots: count('jackpots'),
      prize500: count('prize500'),
      prize1000: count('prize1000'),
      bestStreak: Math.max(0, ...viewer.watchStreaks.map((streak) => streak.streakValue)),
      goldenBeers: viewer.goldenBeers,
      ...towerCounters(viewer.towerBest, viewer.heroes, viewer.towerHelps),
      ...duelCounters(viewer),
      ...bossCounters(viewer),
    },
    streaks: viewer.watchStreaks.map(({ streakValue, createdAt }) => ({
      value: streakValue,
      createdAt: createdAt.toISOString(),
    })),
    heroes: viewer.heroes.map((hero) => ({
      id: hero.heroId,
      name: HEROES.find((item) => item.id === hero.heroId)?.name ?? hero.heroId,
      level: hero.level,
      ascension: hero.ascension,
      active: hero.isActive,
      towerFloor: hero.towerFloor,
      since: hero.createdAt.toISOString(),
    })),
  };
};
