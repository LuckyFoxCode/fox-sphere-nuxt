// Watch streak в базе: рубежи, половинная награда за повтор и защита от дубля.
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { awardWatchStreak } from '../../bot/src/economy/watchStreak';
import { watchStreakReward } from '../../shared/economy';
import { coinsOf, createViewer, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

describe('awardWatchStreak', () => {
  it('нерубежное значение возвращает null и не трогает базу', async () => {
    const viewer = await createViewer(0);
    expect(await awardWatchStreak(viewer, 4)).toBeNull();
    expect(await coinsOf(viewer.id)).toBe(0);
    expect(await prisma.watchStreak.count()).toBe(0);
  });

  it('первый рубеж платит полную награду, повтор — вдвое меньше без новой записи WatchStreak', async () => {
    const viewer = await createViewer(0);
    const full = watchStreakReward(5, false);
    const repeat = watchStreakReward(5, true);

    expect(await awardWatchStreak(viewer, 5)).toEqual({ ...full, isRepeat: false });
    expect(await coinsOf(viewer.id)).toBe(full.coins);
    expect(await prisma.watchStreak.count({ where: { viewerId: viewer.id, streakValue: 5 } })).toBe(1);

    expect(await awardWatchStreak(viewer, 5)).toEqual({ ...repeat, isRepeat: true });
    expect(await coinsOf(viewer.id)).toBe(full.coins + repeat.coins);
    expect(await prisma.watchStreak.count({ where: { viewerId: viewer.id, streakValue: 5 } })).toBe(1);

    const coinsRows = await prisma.coinHistory.findMany({ where: { viewerId: viewer.id } });
    const xpRows = await prisma.xpHistory.findMany({ where: { viewerId: viewer.id } });
    expect(coinsRows.map((row) => [row.amount, row.reason])).toEqual([
      [full.coins, 'WATCH_STREAK'],
      [repeat.coins, 'WATCH_STREAK'],
    ]);
    expect(xpRows.map((row) => [row.amount, row.reason])).toEqual([
      [full.xp, 'WATCH_STREAK'],
      [repeat.xp, 'WATCH_STREAK'],
    ]);
  });
});
