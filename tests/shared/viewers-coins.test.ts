import { describe, expect, it } from 'vitest';
import { COIN_REASON_GROUPS, bucketCoins, coinReasonGroup, inPeriod, periodStart, pickBucketSize, withBalances } from '../../shared/viewers';

const record = (id: number, amount: number, createdAt: string, reason = 'SPIN') => ({ id, amount, reason, createdAt });

describe('withBalances', () => {
  it('rolls the balance back from the current value, newest first', () => {
    const history = [record(3, -100, '2026-11-03T10:00:00Z'), record(2, 500, '2026-11-02T10:00:00Z'), record(1, 200, '2026-11-01T10:00:00Z')];
    // сейчас 1000: после 3-й операции 1000, до неё 1100, после 2-й 1100, до неё 600, после 1-й 600
    expect(withBalances(history, 1000).map((item) => item.balanceAfter)).toEqual([1000, 1100, 600]);
  });

  it('is empty for an empty history', () => {
    expect(withBalances([], 50)).toEqual([]);
  });
});

describe('coinReasonGroup', () => {
  it('maps known reasons to their group and unknown to other', () => {
    expect(coinReasonGroup('JACKPOT')).toBe('roulette');
    expect(coinReasonGroup('BOSS_REWARD')).toBe('rewards');
    expect(coinReasonGroup('HERO_PURCHASE')).toBe('purchases');
    expect(coinReasonGroup('GIFT')).toBe('other');
    expect(coinReasonGroup('SOMETHING_NEW')).toBe('other');
  });

  it('keeps every reason in one group only', () => {
    const all = COIN_REASON_GROUPS.flatMap((group) => [...group.reasons]);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('periods', () => {
  const now = Date.parse('2026-12-01T12:00:00Z');
  const records = [record(1, 1, '2026-11-30T12:00:00Z'), record(2, 1, '2026-11-20T12:00:00Z'), record(3, 1, '2026-10-01T12:00:00Z')];

  it('computes the start and treats all time as no start', () => {
    expect(periodStart(7, now)).toBe(now - 7 * 86_400_000);
    expect(periodStart(null, now)).toBeNull();
  });

  it('keeps only operations inside the period', () => {
    expect(inPeriod(records, 7, now).map((item) => item.id)).toEqual([1]);
    expect(inPeriod(records, 30, now).map((item) => item.id)).toEqual([1, 2]);
    expect(inPeriod(records, null, now).map((item) => item.id)).toEqual([1, 2, 3]);
  });
});

describe('bucketCoins', () => {
  const DAY = 86_400_000;
  const base = Date.UTC(2026, 10, 1);
  const rec = (id: number, offset: number, amount: number, balanceAfter: number) =>
    ({ id, createdAt: new Date(base + offset).toISOString(), amount, reason: 'x', balanceAfter }) as never;

  it('picks the smallest step that keeps the bucket count in range', () => {
    expect(pickBucketSize(DAY)).toBe(3_600_000);
    expect(pickBucketSize(30 * DAY)).toBe(DAY);
    expect(pickBucketSize(5000 * DAY)).toBe(30 * DAY);
  });

  it('sums operations per bucket and carries the balance through empty ones', () => {
    const records = [rec(1, 100, 50, 150), rec(2, 200, -20, 130), rec(3, 3 * DAY + 5, 10, 140)];
    const { size, buckets } = bucketCoins(records, 100, base, base + 4 * DAY);
    expect(size).toBe(3_600_000 * 3);
    const first = buckets[0]!;
    expect([first.income, first.expense, first.count, first.balance]).toEqual([50, 20, 2, 130]);
    expect(buckets[1]!.balance).toBe(130);
    expect(buckets.at(-1)!.balance).toBe(140);
    expect(buckets.reduce((sum, b) => sum + b.count, 0)).toBe(3);
  });

  it('keeps start balance when there are no operations and clamps an edge record', () => {
    expect(bucketCoins([], 70, base, base + DAY).buckets.every((b) => b.balance === 70)).toBe(true);
    const { buckets } = bucketCoins([rec(1, DAY, 5, 75)], 70, base, base + DAY);
    expect(buckets.at(-1)!.count).toBe(1);
  });
});
