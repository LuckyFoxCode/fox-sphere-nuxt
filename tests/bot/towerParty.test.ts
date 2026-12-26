// Кооп-пати на боссов Башни в базе: towerFailedFloor, приглашение/отказ, наёмник-бот, награда и анти-абуз Хелпера.
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import {
  checkPartyEligibility,
  declinePartyInvite,
  openPartyInvite,
  runTowerFight,
  runTowerPartyFight,
} from '../../bot/src/games/tower';
import { TOWER_PARTY_CONFIG } from '../../shared/towerParty';
import { coinsOf, createViewer, giveHero, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

describe('кооп-пати Башни (БД и анти-абуз)', () => {
  it('открывается только на босс-этаже после поражения в соло', async () => {
    const host = await createViewer(500);
    await giveHero(host.id, 'assassin', { level: 1, towerFloor: 4 }); // следующий — босс 5-го этажа

    // До соло-поражения пати закрыто
    const beforeFail = await checkPartyEligibility(host.id);
    expect(beforeFail).toEqual({ ok: false, reason: 'need-solo-fail', floor: 5 });

    // Проигрываем на 5-м этаже в соло (1-й уровень против босса 5-го этажа)
    const solo = await runTowerFight(host.id);
    expect(solo.status).toBe('fought');
    if (solo.status !== 'fought') return;
    expect(solo.fight.won).toBe(false);

    const afterFail = await checkPartyEligibility(host.id);
    expect(afterFail.ok).toBe(true);
    if (!afterFail.ok) return;
    expect(afterFail.floor).toBe(5);
  });

  it('отказ от приглашения не списывает попытку и лимит пати', async () => {
    const host = await createViewer(0);
    const helper = await createViewer(0);
    await giveHero(host.id, 'assassin', { level: 1, towerFloor: 4 });
    await giveHero(helper.id, 'valkyrie', { level: 10, towerFloor: 0 });
    await prisma.viewerHero.update({
      where: { viewerId_heroId: { viewerId: host.id, heroId: 'assassin' } },
      data: { towerFailedFloor: 5 },
    });

    const check = await checkPartyEligibility(host.id);
    expect(check.ok).toBe(true);
    if (!check.ok) return;

    const opened = await openPartyInvite(
      { viewerId: host.id, twitchId: host.twitchId, displayName: host.username },
      check,
      helper.username.toLowerCase(),
      '!',
      { announce: async () => {}, onExpire: async () => {} },
    );
    expect(opened.status).toBe('opened');

    const declined = declinePartyInvite(helper.twitchId);
    expect(declined).toEqual({ host: host.username, helper: helper.username });

    const hostAfter = await prisma.viewer.findUniqueOrThrow({ where: { id: host.id } });
    expect(hostAfter.towerAttemptsUsed).toBe(0);
    expect(hostAfter.towerPartyUsed).toBe(0);
  });

  it('живой помощник получает +40 монет и +1 в towerHelps за победу, повтор тому же хосту в сутки не засчитывается', async () => {
    const host = await createViewer(0);
    const helper = await createViewer(0);
    await giveHero(host.id, 'valkyrie', { level: 20, towerFloor: 4 });
    await giveHero(helper.id, 'necromancer', { level: 20, towerFloor: 0 });
    await prisma.viewerHero.update({
      where: { viewerId_heroId: { viewerId: host.id, heroId: 'valkyrie' } },
      data: { towerFailedFloor: 5 },
    });

    const first = await runTowerPartyFight(host.id, {
      kind: 'viewer',
      viewerId: helper.id,
      twitchId: helper.twitchId,
      displayName: helper.username,
    });
    expect(first.status).toBe('fought');
    if (first.status !== 'fought') return;
    expect(first.fight.won).toBe(true);
    expect(first.helperCounted).toBe(true);
    expect(first.helperCoins).toBe(TOWER_PARTY_CONFIG.HELPER_REWARD_COINS);
    expect(await coinsOf(helper.id)).toBe(TOWER_PARTY_CONFIG.HELPER_REWARD_COINS);

    const helperAfter1 = await prisma.viewer.findUniqueOrThrow({ where: { id: helper.id } });
    expect(helperAfter1.towerHelps).toBe(1);

    // Вторая помощь тому же хосту в тот же день (на следующем босс-этаже 10) — анти-абуз
    await prisma.viewerHero.update({
      where: { viewerId_heroId: { viewerId: host.id, heroId: 'valkyrie' } },
      data: { towerFloor: 9, towerFailedFloor: 10 },
    });
    const second = await runTowerPartyFight(host.id, {
      kind: 'viewer',
      viewerId: helper.id,
      twitchId: helper.twitchId,
      displayName: helper.username,
    });
    expect(second.status).toBe('fought');
    if (second.status !== 'fought') return;
    expect(second.fight.won).toBe(true);
    expect(second.helperCounted).toBe(false);
    expect(second.helperCoins).toBe(0);

    const helperAfter2 = await prisma.viewer.findUniqueOrThrow({ where: { id: helper.id } });
    expect(helperAfter2.towerHelps).toBe(1);
  });

  it('наёмник-бот списывает 150 монет в сток и не пишет TowerHelpLog', async () => {
    const host = await createViewer(200);
    await giveHero(host.id, 'valkyrie', { level: 20, towerFloor: 4 });
    await prisma.viewerHero.update({
      where: { viewerId_heroId: { viewerId: host.id, heroId: 'valkyrie' } },
      data: { towerFailedFloor: 5 },
    });

    const outcome = await runTowerPartyFight(host.id, { kind: 'bot' });
    expect(outcome.status).toBe('fought');
    if (outcome.status !== 'fought') return;
    expect(outcome.helper.isBot).toBe(true);
    expect(outcome.fight.won).toBe(true);

    const botHistory = await prisma.coinHistory.findFirst({
      where: { viewerId: host.id, reason: 'TOWER_PARTY_BOT' },
    });
    expect(botHistory?.amount).toBe(-TOWER_PARTY_CONFIG.BOT_MERCENARY_COST);
    expect(await prisma.towerHelpLog.count()).toBe(0);
  });
});
