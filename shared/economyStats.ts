// Сводка по монетам канала за период: сколько пришло и ушло, по дням, по причинам и по зрителям.
// Считается по истории операций (CoinHistory), поэтому изменения монет без строки в истории сюда не попадают.
// Чистая логика: сервер отдаёт строки, а раскладка по отрезкам и причинам — здесь, с тестами.
import { pickBucketSize } from './viewers';

export type CoinFlowRow = { viewerId: number; amount: number; reason: string; at: number };

export type FlowBucket = { start: number; end: number; income: number; expense: number; count: number };
export type ReasonFlow = { reason: string; income: number; expense: number; count: number };
export type ViewerFlow = { viewerId: number; earned: number; spent: number };

export type CoinSummary = {
  earned: number;
  spent: number;
  count: number;
  // Шаг отрезков, мс
  size: number;
  buckets: FlowBucket[];
  // Причины по убыванию оборота (приход плюс расход)
  reasons: ReasonFlow[];
  viewers: ViewerFlow[];
};

export const summarizeCoins = (rows: readonly CoinFlowRow[], from: number, to: number): CoinSummary => {
  const span = Math.max(to - from, 1);
  const size = pickBucketSize(span);
  const count = Math.max(1, Math.ceil(span / size));
  const buckets: FlowBucket[] = Array.from({ length: count }, (_, index) => ({
    start: from + index * size,
    end: Math.min(from + (index + 1) * size, to),
    income: 0,
    expense: 0,
    count: 0,
  }));
  const reasons = new Map<string, ReasonFlow>();
  const viewers = new Map<number, ViewerFlow>();
  let earned = 0;
  let spent = 0;

  for (const row of rows) {
    const bucket = buckets[Math.min(count - 1, Math.max(0, Math.floor((row.at - from) / size)))]!;
    const reason = reasons.get(row.reason) ?? { reason: row.reason, income: 0, expense: 0, count: 0 };
    const viewer = viewers.get(row.viewerId) ?? { viewerId: row.viewerId, earned: 0, spent: 0 };
    if (row.amount > 0) {
      earned += row.amount;
      bucket.income += row.amount;
      reason.income += row.amount;
      viewer.earned += row.amount;
    } else {
      spent -= row.amount;
      bucket.expense -= row.amount;
      reason.expense -= row.amount;
      viewer.spent -= row.amount;
    }
    bucket.count += 1;
    reason.count += 1;
    reasons.set(row.reason, reason);
    viewers.set(row.viewerId, viewer);
  }

  return {
    earned,
    spent,
    count: rows.length,
    size,
    buckets,
    reasons: [...reasons.values()].sort((a, b) => b.income + b.expense - (a.income + a.expense)),
    viewers: [...viewers.values()],
  };
};

// Первые n зрителей по полю, у кого оно больше нуля
export const topViewers = (viewers: readonly ViewerFlow[], field: 'earned' | 'spent', n = 5): ViewerFlow[] =>
  viewers
    .filter((viewer) => viewer[field] > 0)
    .sort((a, b) => b[field] - a[field] || a.viewerId - b.viewerId)
    .slice(0, n);

export type EconomyPeriod = '7' | '30' | 'all';

export const parseEconomyPeriod = (value: unknown): EconomyPeriod => (value === '7' || value === 'all' ? value : '30');

// Что страница «Экономика» получает от сервера
export type AdminEconomy = {
  period: EconomyPeriod;
  from: number;
  to: number;
  // Монет на руках у всех зрителей сейчас и сколько зрителей с ненулевым балансом
  circulation: number;
  holders: number;
  summary: Omit<CoinSummary, 'viewers'>;
  topEarned: { viewerId: number; username: string; amount: number }[];
  topSpent: { viewerId: number; username: string; amount: number }[];
};

// Что получает отчёт «Экономика» (компонент общий для админки и сайта): топы со ссылкой, если страница её даёт
export type EconomyTopItem = { username: string; amount: number; to?: string };
export type EconomyReportData = Omit<AdminEconomy, 'topEarned' | 'topSpent'> & {
  topEarned: EconomyTopItem[];
  topSpent: EconomyTopItem[];
};
