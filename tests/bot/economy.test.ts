// Всё, что двигает монеты у бота, на настоящей (временной) SQLite: баланс и запись в журнале должны сходиться.
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import {
  ascendHero,
  buyFruit,
  buyHero,
  equipHero,
  getActiveHero,
  invalidateActiveHeroCache,
  setHeroSkin,
} from '../../bot/src/economy/heroes';
import { exchangePointsForCoins } from '../../bot/src/economy/exchange';
import { NotEnoughCoinsError, runSpin } from '../../bot/src/games/roulette';
import { COIN_EXCHANGE_PACKAGES } from '../../shared/economy';
import { getHeroById } from '../../shared/heroes';
import { JACKPOT_SEED, JACKPOT_SHARE, ROULETTE_PRICE } from '../../shared/roulette';
import { fruitPrice } from '../../shared/tower';
import { coinsOf, createViewer, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

const history = (viewerId: number) => prisma.coinHistory.findMany({ where: { viewerId } });

describe('buyHero', () => {
  const robber = getHeroById('robber');

  it('списывает цену, выдаёт героя и пишет в журнал', async () => {
    const viewer = await createViewer(robber.price + 50);
    const result = await buyHero(viewer.id, robber);
    expect(result).toEqual({ status: 'bought', coinsAfter: 50 });
    expect(await coinsOf(viewer.id)).toBe(50);
    expect(await prisma.viewerHero.count({ where: { viewerId: viewer.id, heroId: robber.id } })).toBe(1);
    expect((await history(viewer.id)).map((row) => [row.amount, row.reason])).toEqual([[-robber.price, 'HERO_PURCHASE']]);
  });

  it('не хватает монет: ничего не списывает и не выдаёт', async () => {
    const viewer = await createViewer(robber.price - 1);
    expect(await buyHero(viewer.id, robber)).toEqual({ status: 'insufficient-funds', coins: robber.price - 1, shortfall: 1 });
    expect(await coinsOf(viewer.id)).toBe(robber.price - 1);
    expect(await prisma.viewerHero.count({ where: { viewerId: viewer.id } })).toBe(0);
    expect(await history(viewer.id)).toHaveLength(0);
  });

  it('второй раз того же героя не продаёт', async () => {
    const viewer = await createViewer(robber.price * 2);
    await buyHero(viewer.id, robber);
    expect(await buyHero(viewer.id, robber)).toEqual({ status: 'already-owned' });
    expect(await coinsOf(viewer.id)).toBe(robber.price);
  });
});

describe('одновременные запросы', () => {
  it('двойная покупка героя не списывает дважды', async () => {
    const robber = getHeroById('robber');
    const viewer = await createViewer(robber.price * 2);
    await Promise.allSettled([buyHero(viewer.id, robber), buyHero(viewer.id, robber)]);
    expect(await prisma.viewerHero.count({ where: { viewerId: viewer.id, heroId: robber.id } })).toBe(1);
    expect(await coinsOf(viewer.id)).toBe(robber.price);
  });

  it('два спина на одни монеты: баланс не уходит в минус', async () => {
    const viewer = await createViewer(ROULETTE_PRICE);
    const input = { viewerId: viewer.id, twitchId: 'x', username: 'viewer' };
    await Promise.allSettled([runSpin(input, () => 'empty'), runSpin(input, () => 'empty')]);
    expect(await coinsOf(viewer.id)).toBe(0);
    expect(await history(viewer.id)).toHaveLength(1);
  });
});

describe('buyFruit', () => {
  it('поднимает уровень и списывает цену от текущего уровня', async () => {
    const viewer = await createViewer(10_000);
    await prisma.viewerHero.create({ data: { viewerId: viewer.id, heroId: 'assassin', isActive: true, level: 3 } });
    const price = fruitPrice(3);
    const result = await buyFruit(viewer.id, 'assassin');
    expect(result).toMatchObject({ status: 'eaten', level: 4, price, coinsAfter: 10_000 - price });
    expect((await history(viewer.id))[0]).toMatchObject({ amount: -price, reason: 'FRUIT_PURCHASE' });
  });

  it('без денег уровень не растёт', async () => {
    const viewer = await createViewer(0);
    await prisma.viewerHero.create({ data: { viewerId: viewer.id, heroId: 'assassin', isActive: true } });
    expect((await buyFruit(viewer.id, 'assassin')).status).toBe('insufficient-funds');
    expect((await prisma.viewerHero.findFirstOrThrow({ where: { viewerId: viewer.id } })).level).toBe(1);
  });

  it('на максимальном уровне отказывает', async () => {
    const viewer = await createViewer(1_000_000);
    await prisma.viewerHero.create({
      data: { viewerId: viewer.id, heroId: 'assassin', isActive: true, level: getHeroById('assassin').maxLevel },
    });
    expect((await buyFruit(viewer.id, 'assassin')).status).toBe('max-level');
    expect(await coinsOf(viewer.id)).toBe(1_000_000);
  });
});

describe('ascendHero', () => {
  it('недоступно эволюционным и сабским героям', async () => {
    const viewer = await createViewer(10_000);
    await prisma.viewerHero.create({ data: { viewerId: viewer.id, heroId: 'valkyrie', isActive: true, level: 50 } });
    expect(await ascendHero(viewer.id, 'valkyrie')).toEqual({ status: 'not-eligible' });
    expect(await ascendHero(viewer.id, 'fallen-king')).toEqual({ status: 'not-eligible' });
  });

  it('требует 50 уровень, проверяет баланс и возвышает ★ -> ★★ с записью HERO_ASCENSION', async () => {
    const viewer = await createViewer(3500);
    await prisma.viewerHero.create({ data: { viewerId: viewer.id, heroId: 'thug', isActive: true, level: 49 } });

    expect(await ascendHero(viewer.id, 'thug')).toEqual({ status: 'need-level', needLevel: 50, currentLevel: 49 });

    await prisma.viewerHero.update({
      where: { viewerId_heroId: { viewerId: viewer.id, heroId: 'thug' } },
      data: { level: 50 },
    });
    invalidateActiveHeroCache(viewer.id);

    const first = await ascendHero(viewer.id, 'thug');
    expect(first).toEqual({ status: 'ascended', ascension: 1, price: 1500, coinsAfter: 2000 });
    expect((await getActiveHero(viewer.id)).ascension).toBe(1);

    const second = await ascendHero(viewer.id, 'thug');
    expect(second).toEqual({ status: 'ascended', ascension: 2, price: 2000, coinsAfter: 0 });
    expect((await getActiveHero(viewer.id)).ascension).toBe(2);

    expect(await ascendHero(viewer.id, 'thug')).toEqual({ status: 'max-ascension' });
    expect((await history(viewer.id)).map((row) => [row.amount, row.reason])).toEqual([
      [-1500, 'HERO_ASCENSION'],
      [-2000, 'HERO_ASCENSION'],
    ]);
  });

  it('при нехватке монет не меняет ступень и баланс', async () => {
    const viewer = await createViewer(1499);
    await prisma.viewerHero.create({ data: { viewerId: viewer.id, heroId: 'assassin', isActive: true, level: 50 } });
    expect(await ascendHero(viewer.id, 'assassin')).toEqual({
      status: 'insufficient-funds',
      nextAscension: 1,
      price: 1500,
      coins: 1499,
      shortfall: 1,
    });
    expect(await coinsOf(viewer.id)).toBe(1499);
    expect((await prisma.viewerHero.findFirstOrThrow({ where: { viewerId: viewer.id } })).ascension).toBe(0);
  });
});

describe('exchangePointsForCoins', () => {
  it('начисляет монеты за пакет и пишет CHANGE_POINTS', async () => {
    const viewer = await createViewer(0);
    const result = await exchangePointsForCoins(viewer, 'chest', 'r1');
    expect(result).toEqual({ status: 'ok', coins: COIN_EXCHANGE_PACKAGES.chest.coins });
    expect(await coinsOf(viewer.id)).toBe(COIN_EXCHANGE_PACKAGES.chest.coins);
    expect((await history(viewer.id))[0]).toMatchObject({ reason: 'CHANGE_POINTS', redemptionId: 'r1' });
  });

  it('повтор той же активации ничего не платит', async () => {
    const viewer = await createViewer(0);
    await exchangePointsForCoins(viewer, 'pouch', 'r2');
    expect(await exchangePointsForCoins(viewer, 'pouch', 'r2')).toEqual({ status: 'duplicate' });
    expect(await coinsOf(viewer.id)).toBe(COIN_EXCHANGE_PACKAGES.pouch.coins);
    expect(await history(viewer.id)).toHaveLength(1);
  });
});

describe('runSpin', () => {
  const input = (viewerId: number) => ({ viewerId, twitchId: 'x', username: 'viewer' });

  it('пустой сектор: списание цены и взнос в банк', async () => {
    const viewer = await createViewer(500);
    const result = await runSpin(input(viewer.id), () => 'empty');
    expect(result).toMatchObject({ prizeType: 'empty', coinAmount: 0, jackpotWon: false });
    expect(await coinsOf(viewer.id)).toBe(500 - ROULETTE_PRICE);
    expect((await prisma.systemState.findUniqueOrThrow({ where: { id: 1 } })).jackpotTotal).toBe(JACKPOT_SEED + JACKPOT_SHARE);
  });

  it('денежный приз: баланс и журнал сходятся', async () => {
    const viewer = await createViewer(500);
    await runSpin(input(viewer.id), () => 'coins250');
    expect(await coinsOf(viewer.id)).toBe(500 - ROULETTE_PRICE + 250);
    const rows = await history(viewer.id);
    expect(rows.reduce((sum, row) => sum + row.amount, 0)).toBe(-ROULETTE_PRICE + 250);
  });

  it('джекпот забирает банк вместе с взносом и обнуляет его до стартовой суммы', async () => {
    const viewer = await createViewer(500);
    const result = await runSpin(input(viewer.id), () => 'jackpot');
    const won = JACKPOT_SEED + JACKPOT_SHARE;
    expect(result).toMatchObject({ jackpotWon: true, coinAmount: won, jackpotTotalAfter: JACKPOT_SEED });
    expect(await coinsOf(viewer.id)).toBe(500 - ROULETTE_PRICE + won);
    expect((await prisma.systemState.findUniqueOrThrow({ where: { id: 1 } })).jackpotTotal).toBe(JACKPOT_SEED);
  });

  it('без денег спин не проходит и ничего не меняет', async () => {
    const viewer = await createViewer(ROULETTE_PRICE - 1);
    await expect(runSpin(input(viewer.id), () => 'coins1000')).rejects.toBeInstanceOf(NotEnoughCoinsError);
    expect(await coinsOf(viewer.id)).toBe(ROULETTE_PRICE - 1);
    expect(await history(viewer.id)).toHaveLength(0);
    expect(await prisma.systemState.count()).toBe(0);
  });
});

describe('equipHero, роли и скины эволюции', () => {
  it('сабскрайбер надевает Fallen King бесплатно, при потере подписки откатывается, но прогресс сохраняется', async () => {
    const viewer = await createViewer(0);
    expect(await equipHero(viewer.id, 'fallen-king', { isSubscriber: false })).toEqual({ status: 'access-denied' });
    expect(await equipHero(viewer.id, 'fallen-king', { isSubscriber: true })).toEqual({
      status: 'equipped',
      skin: 'fallen-king',
    });

    await prisma.viewerHero.update({
      where: { viewerId_heroId: { viewerId: viewer.id, heroId: 'fallen-king' } },
      data: { level: 12, towerFloor: 7 },
    });
    invalidateActiveHeroCache(viewer.id);

    // Подписка истекла: оверлей видит assassin, но запись fallen-king остаётся с уровнем 12
    const lapsed = await getActiveHero(viewer.id, { isSubscriber: false });
    expect(lapsed.heroId).toBe('assassin');

    // Подписка вернулась: сразу возвращается fallen-king 12 уровня
    const returned = await getActiveHero(viewer.id, { isSubscriber: true });
    expect(returned.heroId).toBe('fallen-king');
    expect(returned.level).toBe(12);
    const saved = await prisma.viewerHero.findUniqueOrThrow({
      where: { viewerId_heroId: { viewerId: viewer.id, heroId: 'fallen-king' } },
    });
    expect(saved.towerFloor).toBe(7);
  });

  it('стример может надеть скрытого героя и переключать открытые скины эволюции', async () => {
    const viewer = await createViewer(0);
    expect(await equipHero(viewer.id, 'valkyrie', { isBroadcaster: true })).toEqual({
      status: 'equipped',
      skin: 'valkyrie',
    });
    expect(await setHeroSkin(viewer.id, 'valkyrie', 15)).toEqual({
      status: 'locked',
      needLevel: 15,
      currentLevel: 1,
    });

    await prisma.viewerHero.update({
      where: { viewerId_heroId: { viewerId: viewer.id, heroId: 'valkyrie' } },
      data: { level: 50 },
    });
    expect(await setHeroSkin(viewer.id, 'valkyrie', 15)).toEqual({
      status: 'changed',
      tier: 15,
      skin: 'valkyrie/lv15',
    });
    expect(await setHeroSkin(viewer.id, 'valkyrie', null)).toEqual({
      status: 'changed',
      tier: null,
      skin: 'valkyrie/lv50',
    });
  });
});
