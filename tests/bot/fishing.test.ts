// Рыбалка в базе: начисление монет, XP, пополнение банка рулетки и пустой улов.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { grantCatch } from '../../bot/src/games/fishing';
import { JACKPOT_SEED } from '../../shared/roulette';
import { coinsOf, createViewer, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

describe('grantCatch', () => {
  it('монеты: увеличивает баланс и пишет FISH в CoinHistory', async () => {
    const viewer = await createViewer(10);
    const show = await grantCatch(
      viewer.id,
      { catchType: 'coins', coinAmount: 75, xpAmount: 0, bankAmount: 0, rare: false },
      async () => async () => {},
    );
    expect(show).toBeNull();
    expect(await coinsOf(viewer.id)).toBe(85);
    const history = await prisma.coinHistory.findMany({ where: { viewerId: viewer.id } });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ amount: 75, reason: 'FISH' });
  });

  it('опыт: вызывает awardXp, возвращает showXp и пишет XpHistory', async () => {
    const viewer = await createViewer(0);
    const showMock = async () => {};
    const awardXp = vi.fn(async () => showMock);

    const show = await grantCatch(
      viewer.id,
      { catchType: 'xp', coinAmount: 0, xpAmount: 25, bankAmount: 0, rare: false },
      awardXp,
    );

    expect(awardXp).toHaveBeenCalledWith(25);
    expect(show).toBe(showMock);
    const xpHistory = await prisma.xpHistory.findMany({ where: { viewerId: viewer.id } });
    expect(xpHistory).toHaveLength(1);
    expect(xpHistory[0]).toMatchObject({ amount: 25, reason: 'FISH' });
  });

  it('сундук (bank): пополняет джекпот, не трогая баланс и историю зрителя', async () => {
    const viewer = await createViewer(20);
    await grantCatch(
      viewer.id,
      { catchType: 'bank', coinAmount: 0, xpAmount: 0, bankAmount: 150, rare: true },
      async () => async () => {},
    );

    expect(await coinsOf(viewer.id)).toBe(20);
    expect(await prisma.coinHistory.count()).toBe(0);
    const state = await prisma.systemState.findUniqueOrThrow({ where: { id: 1 } });
    expect(state.jackpotTotal).toBe(JACKPOT_SEED + 150);
  });

  it('пустой улов ничего не меняет в базе', async () => {
    const viewer = await createViewer(20);
    await grantCatch(
      viewer.id,
      { catchType: 'empty', coinAmount: 0, xpAmount: 0, bankAmount: 0, rare: false },
      async () => async () => {},
    );
    expect(await coinsOf(viewer.id)).toBe(20);
    expect(await prisma.coinHistory.count()).toBe(0);
    expect(await prisma.xpHistory.count()).toBe(0);
    expect(await prisma.systemState.count()).toBe(0);
  });
});
