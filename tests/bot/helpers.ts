import { prisma } from '../../bot/src/core/db';

// Чистая база перед каждым тестом: порядок учитывает связи (история и герои зависят от зрителя)
export const resetDb = async (): Promise<void> => {
  await prisma.coinHistory.deleteMany();
  await prisma.xpHistory.deleteMany();
  await prisma.watchStreak.deleteMany();
  await prisma.viewerHero.deleteMany();
  await prisma.viewer.deleteMany();
  await prisma.systemState.deleteMany();
};

let counter = 0;
export const createViewer = async (coins: number) => {
  counter += 1;
  return prisma.viewer.create({ data: { twitchId: `t${counter}`, username: `viewer${counter}`, coins } });
};

export const coinsOf = async (viewerId: number): Promise<number> =>
  (await prisma.viewer.findUniqueOrThrow({ where: { id: viewerId } })).coins;
