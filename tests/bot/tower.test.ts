// Башня героев в базе: награды за первый проход, повтор вторым героем без монет, поражение и лимиты.
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { hasTowerAttempts, runTowerFight } from '../../bot/src/games/tower';
import { dayKey, floorCoins, floorXp, lossXp, TOWER_CONFIG, TOWER_FLOORS } from '../../shared/tower';
import { applyBattleCoinsBonus, applyHeroXpBonus } from '../../shared/passives';
import { coinsOf, createViewer, giveHero, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

describe('runTowerFight и hasTowerAttempts', () => {
  it('победа двигает этаж, платит монеты и опыт, пишет TOWER_REWARD', async () => {
    const viewer = await createViewer(0);
    await giveHero(viewer.id, 'assassin', { level: 5 });

    const outcome = await runTowerFight(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;

    expect(outcome.floor).toBe(1);
    expect(outcome.fight.won).toBe(true);
    expect(outcome.coins).toBe(floorCoins(1));
    const expectedXp = applyHeroXpBonus('assassin', floorXp(1));
    expect(outcome.xp).toBe(expectedXp);
    expect(outcome.left).toBe(TOWER_CONFIG.ATTEMPTS_PER_DAY - 1);

    expect(await coinsOf(viewer.id)).toBe(floorCoins(1));
    const history = await prisma.coinHistory.findMany({ where: { viewerId: viewer.id } });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ amount: floorCoins(1), reason: 'TOWER_REWARD' });

    const hero = await prisma.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId: viewer.id, heroId: 'assassin' } } });
    expect(hero.towerFloor).toBe(1);
  });

  it('второй герой на уже пройденном этаже получает опыт, но не монеты', async () => {
    const viewer = await createViewer(0, { towerBest: 2 });
    await giveHero(viewer.id, 'robber', { level: 5, towerFloor: 0 });

    const outcome = await runTowerFight(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;

    expect(outcome.fight.won).toBe(true);
    expect(outcome.coins).toBe(0);
    expect(outcome.xp).toBe(floorXp(1));
    expect(await coinsOf(viewer.id)).toBe(0);
    expect(await prisma.coinHistory.count({ where: { viewerId: viewer.id } })).toBe(0);
  });

  it('поражение тратит попытку, не двигает этаж, но даёт lossXp', async () => {
    const viewer = await createViewer(0);
    // 1-й уровень на 45 этаже (финальный босс) гарантированно проигрывает
    await giveHero(viewer.id, 'assassin', { level: 1, towerFloor: TOWER_FLOORS - 1 });

    const outcome = await runTowerFight(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;

    expect(outcome.fight.won).toBe(false);
    expect(outcome.coins).toBe(0);
    const expectedLossXp = applyHeroXpBonus('assassin', lossXp(TOWER_FLOORS));
    expect(outcome.xp).toBe(expectedLossXp);

    const hero = await prisma.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId: viewer.id, heroId: 'assassin' } } });
    expect(hero.towerFloor).toBe(TOWER_FLOORS - 1);
    expect(hero.level).toBeGreaterThanOrEqual(2);
    expect(outcome.levelUp).toBe(hero.level);
  });

  it('учитывает дневной лимит попыток и сбрасывает его на следующий день', async () => {
    const today = dayKey();
    const viewer = await createViewer(0, { towerAttemptsUsed: TOWER_CONFIG.ATTEMPTS_PER_DAY, towerAttemptsDay: today });
    expect(await hasTowerAttempts(viewer.id)).toBe(false);
    expect(await runTowerFight(viewer.id)).toEqual({ status: 'no-attempts' });

    // Вчерашний день: попытки должны обнулиться
    await prisma.viewer.update({ where: { id: viewer.id }, data: { towerAttemptsDay: '2020-01-01' } });
    expect(await hasTowerAttempts(viewer.id)).toBe(true);
    const outcome = await runTowerFight(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status === 'fought') {
      expect(outcome.left).toBe(TOWER_CONFIG.ATTEMPTS_PER_DAY - 1);
    }
  });

  it('после прохождения всех этажей возвращает complete и не тратит попытку', async () => {
    const viewer = await createViewer(0);
    await giveHero(viewer.id, 'thug', { level: 50, towerFloor: TOWER_FLOORS });

    expect(await runTowerFight(viewer.id)).toEqual({ status: 'complete' });
    const viewerDb = await prisma.viewer.findUniqueOrThrow({ where: { id: viewer.id } });
    expect(viewerDb.towerAttemptsUsed).toBe(0);
  });

  it('танк получает +10% монет за первый проход этажа', async () => {
    const viewer = await createViewer(0);
    await giveHero(viewer.id, 'robber', { level: 5 });

    const outcome = await runTowerFight(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;

    expect(outcome.fight.won).toBe(true);
    expect(outcome.coins).toBe(applyBattleCoinsBonus('robber', floorCoins(1)));
  });

  it('на Lv 50 опыт героя конвертируется в accountXp, а первое покорение 100-го этажа даёт куш и firstConquer', async () => {
    const viewer = await createViewer(0, { towerBest: 99 });
    // Эпический герой Lv 50 (necromancer уверенно берёт 100-й этаж)
    await giveHero(viewer.id, 'necromancer', { level: 50, towerFloor: 99 });

    const outcome = await runTowerFight(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;

    expect(outcome.floor).toBe(100);
    expect(outcome.heroSkin).toBe('necromancer/lv50');
    expect(outcome.xp).toBe(0);
    expect(outcome.fight.won).toBe(true);
    expect(outcome.firstConquer).toBe(true);
    expect(outcome.coins).toBe(TOWER_CONFIG.FINAL_FLOOR_COINS);
    expect(outcome.accountXp).toBeGreaterThan(TOWER_CONFIG.FINAL_FLOOR_ACCOUNT_XP);
  });
});
