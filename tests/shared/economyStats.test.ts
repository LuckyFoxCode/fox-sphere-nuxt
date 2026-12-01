import { describe, expect, it } from 'vitest';
import { parseEconomyPeriod, summarizeCoins, topViewers, type CoinFlowRow } from '../../shared/economyStats';

const DAY = 86_400_000;
const from = Date.UTC(2026, 10, 1);
const row = (viewerId: number, amount: number, reason: string, at: number): CoinFlowRow => ({ viewerId, amount, reason, at });

describe('summarizeCoins', () => {
  const rows = [
    row(1, 100, 'FISH', from + 1000),
    row(1, -40, 'SPIN', from + 2000),
    row(2, 500, 'JACKPOT', from + 3 * DAY),
    row(2, -80, 'SPIN', from + 3 * DAY + 5),
  ];
  const summary = summarizeCoins(rows, from, from + 4 * DAY);

  it('adds up income and expense separately', () => {
    expect(summary.earned).toBe(600);
    expect(summary.spent).toBe(120);
    expect(summary.count).toBe(4);
  });

  it('spreads operations over buckets that cover the whole period', () => {
    expect(summary.buckets.reduce((sum, b) => sum + b.count, 0)).toBe(4);
    expect(summary.buckets[0]!.income).toBe(100);
    expect(summary.buckets[0]!.expense).toBe(40);
    expect(summary.buckets.at(-1)!.end).toBe(from + 4 * DAY);
  });

  it('orders reasons by turnover', () => {
    expect(summary.reasons.map((r) => r.reason)).toEqual(['JACKPOT', 'SPIN', 'FISH']);
    expect(summary.reasons.find((r) => r.reason === 'SPIN')).toEqual({ reason: 'SPIN', income: 0, expense: 120, count: 2 });
  });

  it('keeps per-viewer totals and handles an empty period', () => {
    expect(summary.viewers.find((v) => v.viewerId === 2)).toEqual({ viewerId: 2, earned: 500, spent: 80 });
    const empty = summarizeCoins([], from, from);
    expect(empty.buckets).toHaveLength(1);
    expect(empty.earned + empty.spent + empty.count).toBe(0);
  });

  it('puts a record on the edge of the period into the first or last bucket', () => {
    const edge = summarizeCoins([row(1, 5, 'X', from - 10), row(1, 7, 'X', from + 9 * DAY)], from, from + DAY);
    expect(edge.buckets[0]!.income).toBe(5);
    expect(edge.buckets.at(-1)!.income).toBe(7);
  });
});

describe('topViewers', () => {
  const viewers = [
    { viewerId: 1, earned: 10, spent: 0 },
    { viewerId: 2, earned: 50, spent: 5 },
    { viewerId: 3, earned: 50, spent: 9 },
  ];
  it('sorts by the field, breaks ties by id, drops zeros and limits the count', () => {
    expect(topViewers(viewers, 'earned', 2).map((v) => v.viewerId)).toEqual([2, 3]);
    expect(topViewers(viewers, 'spent').map((v) => v.viewerId)).toEqual([3, 2]);
  });
});

describe('parseEconomyPeriod', () => {
  it('accepts 7 and all, anything else is 30', () => {
    expect(parseEconomyPeriod('7')).toBe('7');
    expect(parseEconomyPeriod('all')).toBe('all');
    expect(parseEconomyPeriod('30')).toBe('30');
    expect(parseEconomyPeriod(undefined)).toBe('30');
    expect(parseEconomyPeriod('999')).toBe('30');
  });
});
