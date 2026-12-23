import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_CATEGORIES } from '../../shared/achievements';
import { ACHIEVEMENT_GROUPS, groupedAchievements } from '../../app/utils/achievements';

describe('groupedAchievements', () => {
  it('covers every achievement category exactly once', () => {
    const groups = groupedAchievements(ACHIEVEMENT_CATEGORIES);
    const ids = groups.flatMap((group) => group.items.map((item) => item.id));
    expect(groups).toHaveLength(ACHIEVEMENT_GROUPS.length);
    expect(ids).toHaveLength(ACHIEVEMENT_CATEGORIES.length);
    expect(new Set(ids).size).toBe(ACHIEVEMENT_CATEGORIES.length);
    expect(new Set(ids)).toEqual(new Set(ACHIEVEMENT_CATEGORIES.map((category) => category.id)));
  });

  it('keeps non-empty groups for roulette, tower, duels, and raid bosses', () => {
    const groups = groupedAchievements(ACHIEVEMENT_CATEGORIES);
    expect(groups.map((group) => group.id)).toEqual(['roulette', 'tower', 'duels', 'raidBoss']);
    for (const group of groups) expect(group.items.length).toBeGreaterThan(0);
  });
});
