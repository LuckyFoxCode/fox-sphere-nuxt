import { describe, expect, it } from 'vitest';
import { newYearInfo } from '../../shared/newYear';

describe('newYearInfo', () => {
  it('counts the days until January 1 of the next year', () => {
    expect(newYearInfo(new Date(2026, 11, 1))).toEqual({ year: 2027, daysLeft: 31 });
    expect(newYearInfo(new Date(2026, 11, 31))).toEqual({ year: 2027, daysLeft: 1 });
  });

  it('says the new year has come in January', () => {
    expect(newYearInfo(new Date(2027, 0, 1))).toEqual({ year: 2027, daysLeft: 0 });
    expect(newYearInfo(new Date(2027, 0, 10))).toEqual({ year: 2027, daysLeft: 0 });
  });
});
