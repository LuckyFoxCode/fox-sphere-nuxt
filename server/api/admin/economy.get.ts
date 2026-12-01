// Сводка по монетам канала за период (?period=7|30|all): обороты по дням и причинам, лидеры. Только чтение.
import { parseEconomyPeriod, summarizeCoins, topViewers, type AdminEconomy } from '../../../shared/economyStats';

const DAY_MS = 86_400_000;

export default defineAdminHandler(async (event): Promise<AdminEconomy> => {
  const period = parseEconomyPeriod(getQuery(event).period);
  const to = Date.now();
  const since = period === 'all' ? null : new Date(to - Number(period) * DAY_MS);

  const [history, viewers] = await Promise.all([
    prisma.coinHistory.findMany({
      where: since ? { createdAt: { gte: since } } : undefined,
      select: { viewerId: true, amount: true, reason: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.viewer.findMany({ select: { id: true, username: true, coins: true } }),
  ]);

  const rows = history.map((item) => ({
    viewerId: item.viewerId,
    amount: item.amount,
    reason: item.reason,
    at: item.createdAt.getTime(),
  }));
  // Всё время: от первой операции; пустая история — от «сейчас»
  const from = since ? since.getTime() : (rows[0]?.at ?? to);
  const { viewers: flows, ...summary } = summarizeCoins(rows, from, to);

  const names = new Map(viewers.map((viewer) => [viewer.id, viewer.username]));
  const named = (field: 'earned' | 'spent') =>
    topViewers(flows, field).map((flow) => ({
      viewerId: flow.viewerId,
      username: names.get(flow.viewerId) ?? `#${flow.viewerId}`,
      amount: flow[field],
    }));

  return {
    period,
    from,
    to,
    circulation: viewers.reduce((sum, viewer) => sum + viewer.coins, 0),
    holders: viewers.filter((viewer) => viewer.coins > 0).length,
    summary,
    topEarned: named('earned'),
    topSpent: named('spent'),
  };
});
