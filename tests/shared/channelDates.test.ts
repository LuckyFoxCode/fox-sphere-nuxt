import { describe, expect, it } from 'vitest';
import { affiliateYears } from '../../shared/channelDates';
import { SEASONS, isInSeasonWindow, type SeasonInfo } from '../../shared/seasons';

const season = (id: string) => SEASONS.find((item) => item.id === id) as SeasonInfo;

describe('личные даты канала', () => {
  it('годовщина партнёрки: в год получения лет нет, дальше растёт', () => {
    expect(affiliateYears(new Date(2026, 0, 12))).toBe(0);
    expect(affiliateYears(new Date(2027, 0, 12))).toBe(1);
    expect(affiliateYears(new Date(2030, 0, 12))).toBe(4);
  });

  it('окно годовщины накрывает 12 января, а окно дня рождения — 18 октября', () => {
    expect(isInSeasonWindow(season('affiliate'), new Date(2027, 0, 12))).toBe(true);
    expect(isInSeasonWindow(season('affiliate'), new Date(2027, 0, 20))).toBe(false);
    expect(isInSeasonWindow(season('birthday'), new Date(2027, 9, 18))).toBe(true);
    expect(isInSeasonWindow(season('birthday'), new Date(2027, 9, 25))).toBe(false);
  });
});
