import { describe, expect, it } from 'vitest';
import type { AchievementUnlockedPayload } from '../../shared/events';
import { achievementAlert, isProgressionAlert, mergeAchievements } from '../../app/utils/alerts';

const makeAchievement = (overrides: Partial<AchievementUnlockedPayload> = {}): AchievementUnlockedPayload => ({
  userId: 'u1',
  username: 'Alice',
  category: 'spins',
  level: 1,
  fromLevel: 0,
  rarity: 1,
  value: 10,
  ...overrides,
});

describe('mergeAchievements', () => {
  it('дедуплицирует по category+level и сортирует сначала более редкие', () => {
    const merged = mergeAchievements(
      [makeAchievement({ category: 'spins', level: 1, rarity: 1, value: 10 })],
      [
        makeAchievement({ category: 'spins', level: 1, rarity: 1, value: 12 }),
        makeAchievement({ category: 'jackpot', level: 1, rarity: 5, value: 1 }),
        makeAchievement({ category: 'tower-floor', level: 2, rarity: 3, value: 10 }),
      ],
    );
    expect(merged.map((a) => a.category)).toEqual(['jackpot', 'tower-floor', 'spins']);
    expect(merged[2]?.value).toBe(12);
  });
});

describe('achievementAlert', () => {
  it('одиночная ачивка остаётся стандартной на 6 с', () => {
    const alert = achievementAlert(makeAchievement());
    expect(alert.label).toBe('achievement unlocked');
    expect(alert.achievements).toHaveLength(1);
    expect(alert.durationMs).toBe(6000);
  });

  it('несколько ачивок одного зрителя склеиваются в одну карточку на 7 с', () => {
    const alert = achievementAlert([
      makeAchievement({ category: 'spins', level: 1, rarity: 1 }),
      makeAchievement({ category: 'jackpot', level: 1, rarity: 5 }),
    ]);
    expect(alert.label).toBe('achievements unlocked');
    expect(alert.achievements).toHaveLength(2);
    expect(alert.achievement?.category).toBe('jackpot');
    expect(alert.durationMs).toBe(7000);
  });
});

describe('isProgressionAlert', () => {
  it('ограничивает только ачивки и повышения уровня', () => {
    expect(isProgressionAlert('achievement')).toBe(true);
    expect(isProgressionAlert('levelup')).toBe(true);
    expect(isProgressionAlert('herolevelup')).toBe(true);
    expect(isProgressionAlert('follow')).toBe(false);
    expect(isProgressionAlert('raid')).toBe(false);
    expect(isProgressionAlert('sub')).toBe(false);
  });
});
