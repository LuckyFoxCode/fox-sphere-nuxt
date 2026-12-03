// Дуэли в базе: вызовы, принятие/отказ, перевод ставок, лимит пар DuelLog и бой с ботом.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { acceptChallenge, declineChallenge, fightBot, openChallenge } from '../../bot/src/games/duel';
import { DUEL_CONFIG, duelPot } from '../../shared/duel';
import { JACKPOT_SEED } from '../../shared/roulette';
import { coinsOf, createViewer, giveHero, resetDb } from './helpers';

const noop = async () => {};

beforeEach(async () => {
  await resetDb();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PvP-дуэль (openChallenge / declineChallenge / acceptChallenge)', () => {
  it('нельзя вызвать себя, чат-бота, неизвестного или без монет', async () => {
    const alice = await createViewer(DUEL_CONFIG.STAKE);
    const poor = await createViewer(DUEL_CONFIG.STAKE - 1);

    expect(await openChallenge(alice, alice.username, { kind: 'viewer', login: alice.username }, noop)).toEqual({ status: 'cannot' });
    expect(await openChallenge(alice, alice.username, { kind: 'viewer', login: 'nightbot' }, noop)).toEqual({ status: 'cannot' });
    expect(await openChallenge(alice, alice.username, { kind: 'viewer', login: 'nobody' }, noop)).toEqual({ status: 'not-found' });
    expect(await openChallenge(alice, alice.username, { kind: 'viewer', login: poor.username }, noop)).toEqual({
      status: 'opponent-broke',
      opponent: poor.username,
    });
    expect(await openChallenge(poor, poor.username, { kind: 'viewer', login: alice.username }, noop)).toEqual({
      status: 'not-enough',
      have: DUEL_CONFIG.STAKE - 1,
    });
  });

  it('отказ закрывает вызов и ничего не списывает', async () => {
    const alice = await createViewer(100);
    const bob = await createViewer(100);

    const opened = await openChallenge(alice, alice.username, { kind: 'viewer', login: bob.username }, noop);
    expect(opened.status).toBe('opened');
    expect(declineChallenge(bob.twitchId)).toEqual({ challenger: alice.username, opponent: bob.username });
    expect(declineChallenge(bob.twitchId)).toBeNull();
    expect(await coinsOf(alice.id)).toBe(100);
    expect(await coinsOf(bob.id)).toBe(100);
  });

  it('вызов сгорает по таймеру и вызывает onExpire', async () => {
    vi.useFakeTimers();
    const alice = await createViewer(100);
    const bob = await createViewer(100);
    const onExpire = vi.fn(async () => {});

    await openChallenge(alice, alice.username, { kind: 'viewer', login: bob.username }, onExpire);
    await vi.advanceTimersByTimeAsync(DUEL_CONFIG.CHALLENGE_TTL_MS);

    expect(onExpire).toHaveBeenCalledWith(bob.username);
    expect(await acceptChallenge(bob.twitchId)).toEqual({ status: 'none' });
  });

  it('принятие переводит ставки, пишет CoinHistory и DuelLog, и учитывает лимит пары в сутки', async () => {
    const alice = await createViewer(500);
    const bob = await createViewer(500);
    await giveHero(alice.id, 'thug', { level: 30 });
    await giveHero(bob.id, 'assassin', { level: 1 });

    // Проводим SAME_OPPONENT_DAILY + 1 дуэль за сутки: первые N идут в статистику, лишняя — нет
    for (let i = 0; i < DUEL_CONFIG.SAME_OPPONENT_DAILY + 1; i += 1) {
      const opened = await openChallenge(alice, alice.username, { kind: 'viewer', login: bob.username }, noop);
      expect(opened.status).toBe('opened');
      const outcome = await acceptChallenge(bob.twitchId);
      expect(outcome.status).toBe('fought');
      if (outcome.status === 'fought') {
        expect(outcome.pot).toBe(duelPot());
        expect(outcome.counted).toBe(i < DUEL_CONFIG.SAME_OPPONENT_DAILY);
      }
    }

    expect(await coinsOf(alice.id) + (await coinsOf(bob.id))).toBe(1000);
    const logs = await prisma.duelLog.findMany();
    expect(logs).toHaveLength(DUEL_CONFIG.SAME_OPPONENT_DAILY + 1);
    expect(logs.filter((row) => row.counted)).toHaveLength(DUEL_CONFIG.SAME_OPPONENT_DAILY);

    const aliceDb = await prisma.viewer.findUniqueOrThrow({ where: { id: alice.id } });
    const bobDb = await prisma.viewer.findUniqueOrThrow({ where: { id: bob.id } });
    expect(aliceDb.duelWins + bobDb.duelWins).toBe(DUEL_CONFIG.SAME_OPPONENT_DAILY);
  });

  it('если один из участников потратил монеты до принятия — ставки не списываются', async () => {
    const alice = await createViewer(100);
    const bob = await createViewer(100);

    await openChallenge(alice, alice.username, { kind: 'viewer', login: bob.username }, noop);
    await prisma.viewer.update({ where: { id: bob.id }, data: { coins: 10 } });

    const outcome = await acceptChallenge(bob.twitchId);
    expect(outcome).toEqual({ status: 'broke', who: bob.username, stake: DUEL_CONFIG.STAKE, challenger: alice.username });
    expect(await coinsOf(alice.id)).toBe(100);
    expect(await coinsOf(bob.id)).toBe(10);
    expect(await prisma.coinHistory.count()).toBe(0);
  });
});

describe('бой с ботом (fightBot)', () => {
  it('при победе возвращает ставку, растит серию и опыт героя', async () => {
    const viewer = await createViewer(100);
    await giveHero(viewer.id, 'thug', { level: 20 });

    const outcome = await fightBot(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;

    expect(outcome.won).toBe(true);
    expect(outcome.streak).toBe(1);
    expect(outcome.left).toBe(DUEL_CONFIG.BOT_FIGHTS_PER_DAY - 1);
    expect(await coinsOf(viewer.id)).toBe(100);
    expect(await prisma.systemState.count()).toBe(0);

    const reasons = (await prisma.coinHistory.findMany({ where: { viewerId: viewer.id } })).map((row) => row.reason);
    expect(reasons).toEqual(['DUEL_BOT_STAKE', 'DUEL_BOT_REFUND']);

    const hero = await prisma.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId: viewer.id, heroId: 'thug' } } });
    expect(hero.xp).toBe(DUEL_CONFIG.BOT_XP_WIN);
  });

  it('при поражении сбрасывает серию и отправляет ставку в банк рулетки', async () => {
    const viewer = await createViewer(100, { botStreak: 4, botBestStreak: 4 });
    // Серия 4 -> бот 9 уровня против 1 уровня зрителя побеждает
    await giveHero(viewer.id, 'assassin', { level: 1 });

    const outcome = await fightBot(viewer.id);
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;

    expect(outcome.won).toBe(false);
    expect(outcome.streak).toBe(0);
    expect(await coinsOf(viewer.id)).toBe(100 - DUEL_CONFIG.STAKE);

    const state = await prisma.systemState.findUniqueOrThrow({ where: { id: 1 } });
    expect(state.jackpotTotal).toBe(JACKPOT_SEED + DUEL_CONFIG.STAKE);

    const viewerDb = await prisma.viewer.findUniqueOrThrow({ where: { id: viewer.id } });
    expect(viewerDb.botBestStreak).toBe(4);
  });

  it('соблюдает дневной лимит боёв и проверяет баланс', async () => {
    const poor = await createViewer(DUEL_CONFIG.STAKE - 1);
    expect(await fightBot(poor.id)).toEqual({ status: 'broke', have: DUEL_CONFIG.STAKE - 1 });

    const capped = await createViewer(500);
    await giveHero(capped.id, 'assassin', { level: 1 });
    for (let i = 0; i < DUEL_CONFIG.BOT_FIGHTS_PER_DAY; i += 1) {
      expect((await fightBot(capped.id)).status).toBe('fought');
    }
    expect(await fightBot(capped.id)).toEqual({ status: 'no-fights' });
  });
});
