import { prisma } from '../../bot/src/core/db';

// Чистая база перед каждым тестом: порядок учитывает связи (история и герои зависят от зрителя)
export const resetDb = async (): Promise<void> => {
  await prisma.coinHistory.deleteMany();
  await prisma.xpHistory.deleteMany();
  await prisma.watchStreak.deleteMany();
  await prisma.duelLog.deleteMany();
  await prisma.towerHelpLog.deleteMany();
  await prisma.viewerHero.deleteMany();
  await prisma.viewer.deleteMany();
  await prisma.channelFollower.deleteMany();
  await prisma.followerSnapshot.deleteMany();
  await prisma.systemState.deleteMany();
};

let counter = 0;
export const createViewer = async (coins: number, extra: Record<string, unknown> = {}) => {
  counter += 1;
  return prisma.viewer.create({ data: { twitchId: `t${counter}`, username: `viewer${counter}`, coins, ...extra } });
};

export const giveHero = (
  viewerId: number,
  heroId = 'assassin',
  opts: { level?: number; isActive?: boolean; towerFloor?: number } = {},
) =>
  prisma.viewerHero.create({
    data: {
      viewerId,
      heroId,
      isActive: opts.isActive ?? true,
      level: opts.level ?? 1,
      towerFloor: opts.towerFloor ?? 0,
    },
  });

export const coinsOf = async (viewerId: number): Promise<number> =>
  (await prisma.viewer.findUniqueOrThrow({ where: { id: viewerId } })).coins;
