import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { runExtHeroAction } from '../../bot/src/economy/heroActions';
import { invalidateActiveHeroCache } from '../../bot/src/economy/heroes';
import { getHeroById } from '../../shared/heroes';
import { fruitPrice } from '../../shared/tower';
import { coinsOf, createViewer, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

describe('runExtHeroAction', () => {
  it('возвращает VIEWER_NOT_FOUND для неизвестного twitchId', async () => {
    const res = await runExtHeroAction({
      action: 'buy-hero',
      twitchId: 'missing-id',
      isBroadcaster: false,
      heroId: 'robber',
    });
    expect(res).toMatchObject({ ok: false, status: 404, error: { code: 'VIEWER_NOT_FOUND' } });
  });

  it('покупает героя, надевает его и запрещает скрытых и ролевых', async () => {
    const robber = getHeroById('robber');
    const viewer = await createViewer(robber.price + 100);

    const hidden = await runExtHeroAction({
      action: 'buy-hero',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      heroId: 'valkyrie',
    });
    expect(hidden).toMatchObject({ ok: false, status: 403, error: { code: 'HERO_NOT_RELEASED' } });

    const roleOnly = await runExtHeroAction({
      action: 'buy-hero',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      heroId: 'fallen-maiden',
    });
    expect(roleOnly).toMatchObject({ ok: false, status: 403, error: { code: 'ROLE_ONLY_HERO' } });

    const bought = await runExtHeroAction({
      action: 'buy-hero',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      heroId: 'robber',
    });
    expect(bought).toEqual({ ok: true, heroId: 'robber', price: robber.price, coinsAfter: 100 });
    expect(await coinsOf(viewer.id)).toBe(100);

    const equipped = await runExtHeroAction({
      action: 'use-hero',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      heroId: 'robber',
    });
    expect(equipped).toEqual({ ok: true, heroId: 'robber', skin: 'robber' });

    const already = await runExtHeroAction({
      action: 'use-hero',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      heroId: 'robber',
    });
    expect(already).toMatchObject({ ok: false, status: 409, error: { code: 'ALREADY_ACTIVE' } });
  });

  it('кормит фруктом активного героя и проверяет возвышение', async () => {
    const viewer = await createViewer(5000);
    await prisma.viewerHero.create({
      data: { viewerId: viewer.id, heroId: 'assassin', isActive: true, level: 49 },
    });
    invalidateActiveHeroCache(viewer.id);

    const needLv = await runExtHeroAction({
      action: 'ascend-hero',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
    });
    expect(needLv).toMatchObject({ ok: false, status: 409, error: { code: 'ASCEND_NEED_LEVEL' } });

    // Прокачиваем до 50 уровня фруктом
    const p49 = fruitPrice(49);
    await prisma.viewer.update({ where: { id: viewer.id }, data: { coins: p49 + 2000 } });
    const fruit = await runExtHeroAction({
      action: 'buy-fruit',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
    });
    expect(fruit).toEqual({
      ok: true,
      heroId: 'assassin',
      level: 50,
      price: p49,
      coinsAfter: 2000,
      skin: 'assassin',
    });

    const asc = await runExtHeroAction({
      action: 'ascend-hero',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
    });
    expect(asc).toEqual({
      ok: true,
      heroId: 'assassin',
      ascension: 1,
      price: 1500,
      coinsAfter: 500,
    });
  });

  it('переключает скин эволюции и проверяет блокировку по уровню', async () => {
    const viewer = await createViewer(100);
    await prisma.viewerHero.create({
      data: { viewerId: viewer.id, heroId: 'valkyrie', isActive: true, level: 20 },
    });
    invalidateActiveHeroCache(viewer.id);

    const locked = await runExtHeroAction({
      action: 'use-skin',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      skinTier: 50,
    });
    expect(locked).toMatchObject({ ok: false, status: 409, error: { code: 'SKIN_LOCKED' } });

    const invalid = await runExtHeroAction({
      action: 'use-skin',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      skinTier: 25,
    });
    expect(invalid).toMatchObject({ ok: false, status: 400, error: { code: 'INVALID_SKIN_TIER' } });

    const ok = await runExtHeroAction({
      action: 'use-skin',
      twitchId: viewer.twitchId,
      isBroadcaster: false,
      skinTier: 1,
    });
    expect(ok).toEqual({ ok: true, heroId: 'valkyrie', skin: 'valkyrie', skinTier: 1 });
  });
});
