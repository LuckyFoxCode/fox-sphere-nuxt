import { describe, expect, it } from 'vitest';
import {
  getRankConfigByLevel,
  getRankIconTier,
  MAX_ICON_TIER,
  RANK_TIERS,
  SPECIAL_RANKS,
  TITLE_CONFIG,
} from '../shared/titles';

describe('shared/titles', () => {
  it('возвращает спецзвания для стримера и бота приоритетнее уровня', () => {
    expect(getRankConfigByLevel(100, true, false)).toEqual(SPECIAL_RANKS.BROADCASTER);
    expect(getRankConfigByLevel(50, false, true)).toEqual(SPECIAL_RANKS.BOT);
    expect(getRankConfigByLevel(100, true, true)).toEqual(SPECIAL_RANKS.BROADCASTER);
  });

  it('подбирает звание по пограничным уровням 1–100+', () => {
    expect(getRankConfigByLevel(undefined).rankTitle).toBe('NEWBIE');
    expect(getRankConfigByLevel(0).rankTitle).toBe('NEWBIE');
    expect(getRankConfigByLevel(1).rankTitle).toBe('NEWBIE');
    expect(getRankConfigByLevel(5).rankTitle).toBe('NEWBIE');
    expect(getRankConfigByLevel(6).rankTitle).toBe('ROOKIE');
    expect(getRankConfigByLevel(24)).toMatchObject({ rankTitle: 'FIGHTER', tier: 3, gradient: RANK_TIERS[3].gradient });
    expect(getRankConfigByLevel(50)).toMatchObject({ rankTitle: 'EXPERT', tier: 4 });
    expect(getRankConfigByLevel(99)).toMatchObject({ rankTitle: 'SUPREME', tier: 9 });
    expect(getRankConfigByLevel(100)).toMatchObject({ rankTitle: 'OVERLORD', tier: 10 });
    expect(getRankConfigByLevel(150)).toMatchObject({ rankTitle: 'OVERLORD', tier: 10 });
  });

  it('ограничивает tier иконки в диапазоне 1..MAX_ICON_TIER', () => {
    expect(MAX_ICON_TIER).toBe(9);
    expect(getRankIconTier(0)).toBe(1);
    expect(getRankIconTier(3)).toBe(3);
    expect(getRankIconTier(9)).toBe(9);
    expect(getRankIconTier(10)).toBe(9);
    expect(getRankIconTier(2.8)).toBe(2);
  });

  it('хранит непрерывные диапазоны уровней без пропусков', () => {
    expect(TITLE_CONFIG[0]?.minLvl).toBe(1);
    for (let i = 1; i < TITLE_CONFIG.length; i++) {
      expect(TITLE_CONFIG[i]!.minLvl).toBe(TITLE_CONFIG[i - 1]!.maxLvl + 1);
    }
    expect(TITLE_CONFIG.at(-1)?.maxLvl).toBe(Infinity);
  });
});
