// Рейд-босс в базе: окно вступления, отмена, полный бой, выплаты монет/опыта, счётчики ачивок и тест-режим.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { cancelRaidBoss, configureRaidBoss, getRaidBossState, isRaidBossActive, joinRaidBoss, startRaidBoss } from '../../bot/src/games/raidBoss';
import { getRaidBossSettings, saveRaidBossSettings } from '../../bot/src/games/raidBossSettings';
import { RAID_BOSS_CONFIG, raidBossPot } from '../../shared/raidBoss';
import { coinsOf, createViewer, giveHero, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
  configureRaidBoss({ say: async () => {} });
  vi.useFakeTimers();
});

afterEach(async () => {
  cancelRaidBoss();
  await vi.runAllTimersAsync();
  vi.useRealTimers();
});

describe('startRaidBoss / joinRaidBoss / cancelRaidBoss', () => {
  it('не запускает второго босса, пока активен текущий, и отклоняет повторный вход', async () => {
    const v1 = await createViewer(0);
    await giveHero(v1.id, 'assassin');

    expect(startRaidBoss({ source: { kind: 'manual', by: null } }).status).toBe('started');
    expect(isRaidBossActive()).toBe(true);
    expect(getRaidBossState()?.phase).toBe('joining');
    expect(startRaidBoss({ source: { kind: 'manual', by: null } })).toEqual({ status: 'busy' });

    expect(await joinRaidBoss(v1, v1.username)).toBe('joined');
    expect(getRaidBossState()?.fighters).toHaveLength(1);
    expect(getRaidBossState()?.count).toBe(1);
    expect(await joinRaidBoss(v1, v1.username)).toBe('already');

    expect(cancelRaidBoss()).toBe(true);
    expect(isRaidBossActive()).toBe(false);
    expect(getRaidBossState()).toBeNull();
    expect(await joinRaidBoss(v1, v1.username)).toBe('closed');
  });

  it('меньше двух участников — босс уходит, срабатывает onCancelled, база не тронута', async () => {
    const v1 = await createViewer(100);
    await giveHero(v1.id, 'assassin');
    const onCancelled = vi.fn(async () => {});
    const onFought = vi.fn(async () => {});

    startRaidBoss({ source: { kind: 'manual', by: null }, onCancelled, onFought });
    await joinRaidBoss(v1, v1.username);

    await vi.advanceTimersByTimeAsync(RAID_BOSS_CONFIG.JOIN_WINDOW_MS);

    expect(onCancelled).toHaveBeenCalledTimes(1);
    expect(onFought).not.toHaveBeenCalled();
    expect(isRaidBossActive()).toBe(false);
    expect(await coinsOf(v1.id)).toBe(100);
    expect((await prisma.viewer.findUniqueOrThrow({ where: { id: v1.id } })).bossFights).toBe(0);
  });
});

describe('полный бой и выплаты', () => {
  it('выплачивает монеты, опыт и обновляет счётчики участников и призывателя', async () => {
    const summoner = await createViewer(0);
    const v1 = await createViewer(0);
    const v2 = await createViewer(0);
    const v3 = await createViewer(0);
    const v4 = await createViewer(0);
    for (const v of [v1, v2, v3, v4]) await giveHero(v.id, 'thug');

    const onCancelled = vi.fn(async () => {});
    const onFought = vi.fn(async () => {});

    startRaidBoss({
      source: { kind: 'reward', by: summoner.username },
      summoner: { viewerId: summoner.id, twitchId: summoner.twitchId, username: summoner.username },
      onCancelled,
      onFought,
    });

    for (const v of [v1, v2, v3, v4]) {
      expect(await joinRaidBoss(v, v.username)).toBe('joined');
    }

    // Проматываем окно вступления, весь бой, показ итога и паузы между ачивками
    await vi.advanceTimersByTimeAsync(RAID_BOSS_CONFIG.JOIN_WINDOW_MS);
    expect(onFought).toHaveBeenCalledTimes(1);
    expect(onCancelled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(RAID_BOSS_CONFIG.FIGHT_MS + RAID_BOSS_CONFIG.END_SHOW_MS + 10_000);
    expect(isRaidBossActive()).toBe(false);

    const fighters = await prisma.viewer.findMany({ where: { id: { in: [v1.id, v2.id, v3.id, v4.id] } }, orderBy: { id: 'asc' } });
    for (const fighter of fighters) {
      expect(fighter.bossFights).toBe(1);
      expect(fighter.coins).toBeGreaterThan(0);
      expect(fighter.xp).toBeGreaterThan(0);
    }
    expect(fighters[0]?.bossFirstBloods).toBe(1);
    expect(fighters.slice(1).every((f) => f.bossFirstBloods === 0)).toBe(true);

    const coinRows = await prisma.coinHistory.findMany({ where: { reason: 'RAID_BOSS' } });
    expect(coinRows).toHaveLength(4);

    // Если отряд победил — проверяем банк, последний удар и MVP
    if (fighters[0]?.bossWins === 1) {
      const totalCoins = fighters.reduce((sum, f) => sum + f.coins, 0);
      expect(totalCoins).toBeGreaterThanOrEqual(raidBossPot(4) - 4);
      expect(totalCoins).toBeLessThanOrEqual(raidBossPot(4));
      expect(fighters.reduce((sum, f) => sum + f.bossLastHits, 0)).toBe(1);
      expect(fighters.reduce((sum, f) => sum + f.bossMvps, 0)).toBe(1);
    }

    const summonerDb = await prisma.viewer.findUniqueOrThrow({ where: { id: summoner.id } });
    expect(summonerDb.bossSummons).toBe(1);
  });

  it('тестовый режим прогоняет бой без записей в базу', async () => {
    startRaidBoss({ source: { kind: 'manual', by: null }, test: { fighters: 3 } });
    await vi.advanceTimersByTimeAsync(RAID_BOSS_CONFIG.JOIN_WINDOW_MS + RAID_BOSS_CONFIG.FIGHT_MS + RAID_BOSS_CONFIG.END_SHOW_MS + 10_000);

    expect(isRaidBossActive()).toBe(false);
    expect(await prisma.viewer.count()).toBe(0);
    expect(await prisma.coinHistory.count()).toBe(0);
  });

  it('сохраняет ручной модификатор в настройках и пробрасывает его вместе с smallSquad в состояние боя', async () => {
    await saveRaidBossSettings({ modifier: 'festive' });
    expect((await getRaidBossSettings()).modifier).toBe('festive');

    const v1 = await createViewer(0);
    const v2 = await createViewer(0);
    await giveHero(v1.id, 'assassin');
    await giveHero(v2.id, 'thug');

    startRaidBoss({ source: { kind: 'admin', by: null } });
    expect(getRaidBossState()?.modifier).toBe('festive');

    await joinRaidBoss(v1, v1.username);
    await joinRaidBoss(v2, v2.username);

    await vi.advanceTimersByTimeAsync(RAID_BOSS_CONFIG.JOIN_WINDOW_MS);
    const state = getRaidBossState();
    expect(state?.phase).toBe('fighting');
    expect(state?.modifier).toBe('festive');
    expect(state?.smallSquad).toBe(true);

    await saveRaidBossSettings({ modifier: 'none' });
    expect((await getRaidBossSettings()).modifier).toBe('none');
  });
});
