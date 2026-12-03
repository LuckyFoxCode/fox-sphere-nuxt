// VIP-лотерея в базе: недельный XP, выдача билета, розыгрыш и сброс старых победителей.
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { awardLotteryXp, getLotteryWinners, getTicketHolders, runDraw } from '../../bot/src/games/lottery';
import { LOTTERY_CONFIG } from '../../shared/lottery';
import { createViewer, resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
});

describe('awardLotteryXp', () => {
  it('пропускает постоянного VIP и соблюдает кулдаун', async () => {
    const vip = await createViewer(0, { isPermanentVip: true });
    expect(await awardLotteryXp(vip, 100_000)).toBe('skipped');

    const viewer = await createViewer(0);
    expect(await awardLotteryXp(viewer, 100_000)).toBe('progress');
    expect(await awardLotteryXp(viewer, 100_000 + LOTTERY_CONFIG.XP_COOLDOWN_MS - 1)).toBe('cooldown');
    expect(await awardLotteryXp(viewer, 100_000 + LOTTERY_CONFIG.XP_COOLDOWN_MS)).toBe('progress');

    const updated = await prisma.viewer.findUniqueOrThrow({ where: { id: viewer.id } });
    expect(updated.xpThisWeek).toBe(LOTTERY_CONFIG.XP_PER_MESSAGE * 2);
  });

  it('выдаёт билет ровно при достижении порога', async () => {
    const viewer = await createViewer(0, { xpThisWeek: LOTTERY_CONFIG.TICKET_XP_THRESHOLD - LOTTERY_CONFIG.XP_PER_MESSAGE });
    expect(await awardLotteryXp(viewer, 200_000)).toBe('ticket');

    const updated = await prisma.viewer.findUniqueOrThrow({ where: { id: viewer.id } });
    expect(updated.hasTicket).toBe(true);
    // Повторное сообщение после получения билета уже не возвращает 'ticket'
    expect(await awardLotteryXp(updated, 200_000 + LOTTERY_CONFIG.XP_COOLDOWN_MS)).toBe('progress');
  });
});

describe('runDraw', () => {
  it('без участников возвращает empty, но сбрасывает старых победителей и недельный XP', async () => {
    const oldVip = await createViewer(0, { isLuckyVip: true, xpThisWeek: 50 });
    const permVip = await createViewer(0, { isPermanentVip: true, hasTicket: true, xpThisWeek: 120 });

    const outcome = await runDraw();
    expect(outcome.kind).toBe('empty');
    expect(outcome.oldWinners).toEqual([{ twitchId: oldVip.twitchId, username: oldVip.username }]);

    const oldVipDb = await prisma.viewer.findUniqueOrThrow({ where: { id: oldVip.id } });
    const permVipDb = await prisma.viewer.findUniqueOrThrow({ where: { id: permVip.id } });
    expect(oldVipDb.isLuckyVip).toBe(false);
    expect(oldVipDb.xpThisWeek).toBe(0);
    expect(permVipDb.isPermanentVip).toBe(true);
    expect(permVipDb.hasTicket).toBe(false);
  });

  it('выбирает победителей, переносит isLuckyVip и отмечает returning', async () => {
    const prev = await createViewer(0, { isLuckyVip: true, hasTicket: true, xpThisWeek: 100 });
    const newcomer = await createViewer(0, { hasTicket: true, xpThisWeek: 100 });
    const permVip = await createViewer(0, { isPermanentVip: true, hasTicket: true });

    expect(await getTicketHolders()).toHaveLength(3);

    // Детерминированный random = 0: shuffle оставляет порядок элементов, сдвигая первый в конец на каждом шаге
    const outcome = await runDraw(() => 0);
    expect(outcome.kind).toBe('drawn');
    if (outcome.kind !== 'drawn') return;

    expect(outcome.participants).toHaveLength(2);
    expect(outcome.participants.map((p) => p.twitchId)).not.toContain(permVip.twitchId);
    expect(outcome.winners).toHaveLength(2);
    expect(outcome.winners.find((w) => w.twitchId === prev.twitchId)?.returning).toBe(true);
    expect(outcome.winners.find((w) => w.twitchId === newcomer.twitchId)?.returning).toBe(false);

    expect(await getLotteryWinners()).toHaveLength(2);
    expect(await getTicketHolders()).toHaveLength(0);
  });
});
