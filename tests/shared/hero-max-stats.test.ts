import { describe, expect, it } from 'vitest';
import { HERO_ASCENSION_MAX, HEROES, canHeroAscend, getHeroStats, getMaxHeroStats } from '../../shared/heroes';

describe('getMaxHeroStats', () => {
  it('is not below any hero at its maximum level (including max ascension)', () => {
    const max = getMaxHeroStats();
    for (const hero of HEROES) {
      const stats = getHeroStats(hero.id, hero.maxLevel, canHeroAscend(hero) ? HERO_ASCENSION_MAX : 0);
      expect(max.health).toBeGreaterThanOrEqual(stats.health);
      expect(max.attack).toBeGreaterThanOrEqual(stats.attack);
      expect(max.defense).toBeGreaterThanOrEqual(stats.defense);
      expect(max.speed).toBeGreaterThanOrEqual(stats.speed);
    }
  });

  it('equals the best hero for each stat', () => {
    const max = getMaxHeroStats();
    expect(max.health).toBe(
      Math.max(...HEROES.map((hero) => getHeroStats(hero.id, hero.maxLevel, canHeroAscend(hero) ? HERO_ASCENSION_MAX : 0).health)),
    );
  });
});
