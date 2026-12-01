import { describe, expect, it } from 'vitest';
import { COIN_REASONS, coinTotals } from '../../shared/viewers';

describe('coinTotals', () => {
  it('splits income and spending and ignores zero', () => {
    expect(coinTotals([{ amount: 500 }, { amount: -100 }, { amount: 0 }, { amount: 1000 }, { amount: -2500 }])).toEqual({
      earned: 1500,
      spent: 2600,
    });
  });

  it('is zero for an empty history', () => {
    expect(coinTotals([])).toEqual({ earned: 0, spent: 0 });
  });
});

describe('COIN_REASONS', () => {
  it('has a label for the reasons the admin shows', () => {
    expect(COIN_REASONS.SPIN).toBe('Спин рулетки');
  });
});
