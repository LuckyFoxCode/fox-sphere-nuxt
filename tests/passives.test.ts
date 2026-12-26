import { describe, expect, it } from 'vitest';
import {
  applyBattleCoinsBonus,
  applyBonusXpPassive,
  applyFishingBonus,
  applyHeroXpBonus,
  applyRouletteCoinsBonus,
  calcTankRaidAura,
  formatPassiveTierLabel,
  getHeroPassiveTier,
  getPassiveTier,
  isPassiveProcKind,
  PASSIVE_COMBAT_RAID,
  ROLE_PASSIVES,
  tierIndex,
  rollChatXpBonus,
} from '../shared/passives';
import { getHeroById, type HeroRole } from '../shared/heroes';
import type { SiteLocale } from '../shared/siteLocale';
import { runBattle } from '../shared/tower';
import { simulateDuel } from '../shared/duel';
import { simulateRaidBoss } from '../shared/raidBoss';
import { isHeroXpGainPayload } from '../shared/events/guards';

describe('shared/passives', () => {
  it('validates PassiveProcKind', () => {
    for (const kind of ['thorns', 'crit', 'fury', 'pierce', 'double', 'flash']) {
      expect(isPassiveProcKind(kind)).toBe(true);
    }
    expect(isPassiveProcKind('unknown')).toBe(false);
    expect(isPassiveProcKind(123)).toBe(false);
  });

  it('resolves passive tier from evolution thresholds without pay-to-win', () => {
    // Базовый герой без эволюций — ступень I до Возвышения, ★ -> II, ★★ -> III
    expect(getHeroPassiveTier('assassin', 1)).toBe(1);
    expect(getHeroPassiveTier('assassin', 50)).toBe(1);
    expect(getHeroPassiveTier('assassin', 50, 1)).toBe(2);
    expect(getHeroPassiveTier('assassin', 50, 2)).toBe(3);
    // Сабский / модовский герой — растёт по тем же порогам уровня (15 -> II, 50 -> III)
    expect(getHeroPassiveTier('fallen-king', 1)).toBe(1);
    expect(getHeroPassiveTier('fallen-king', 15)).toBe(2);
    expect(getHeroPassiveTier('fallen-king', 50)).toBe(3);
    expect(getHeroPassiveTier('orc', 15)).toBe(2);
    expect(getHeroPassiveTier('orc', 50)).toBe(3);

    // Эволюционный герой — I -> II (Lv 15) -> III (Lv 50)
    expect(getHeroPassiveTier('valkyrie', 1)).toBe(1);
    expect(getHeroPassiveTier('valkyrie', 14)).toBe(1);
    expect(getHeroPassiveTier('valkyrie', 15)).toBe(2);
    expect(getHeroPassiveTier('valkyrie', 49)).toBe(2);
    expect(getHeroPassiveTier('valkyrie', 50)).toBe(3);

    expect(getPassiveTier(getHeroById('golem'))).toBe(1);
    expect(tierIndex(1)).toBe(0);
    expect(tierIndex(2)).toBe(1);
    expect(tierIndex(3)).toBe(2);
    expect(formatPassiveTierLabel(1)).toBe('I');
    expect(formatPassiveTierLabel(2)).toBe('II');
    expect(formatPassiveTierLabel(3)).toBe('III');
  });

  it('calculates tank squad aura with cap', () => {
    expect(calcTankRaidAura([{ heroId: 'thug' }, { heroId: 'assassin' }])).toBe(0);
    expect(calcTankRaidAura([{ heroId: 'robber' }])).toBe(0.05);
    expect(calcTankRaidAura([{ heroId: 'robber', level: 50, ascension: 1 }])).toBe(0.065);
    expect(calcTankRaidAura([{ heroId: 'robber', level: 50, ascension: 2 }])).toBe(0.08);
    expect(calcTankRaidAura([{ heroId: 'golem', level: 15 }])).toBe(0.065);
    expect(calcTankRaidAura([{ heroId: 'golem', level: 50 }])).toBe(0.08);
    // Два танка III ступени упираются в потолок 0.15 (0.08 + 0.08 = 0.16 -> 0.15)
    expect(
      calcTankRaidAura([
        { heroId: 'golem', level: 50 },
        { heroId: 'minotaur', level: 50 },
      ]),
    ).toBe(PASSIVE_COMBAT_RAID.tank.auraCap);
  });

  it('applies non-combat bonuses only for matching role', () => {
    // tank: +10% battle coins
    expect(applyBattleCoinsBonus('robber', 100)).toBe(110);
    expect(applyBattleCoinsBonus('robber', 1)).toBe(2);
    expect(applyBattleCoinsBonus('robber', 0)).toBe(0);
    expect(applyBattleCoinsBonus('thug', 100)).toBe(100);

    // assassin: +10% roulette coins (except jackpot)
    expect(applyRouletteCoinsBonus('thug', 50, false)).toBe(55);
    expect(applyRouletteCoinsBonus('thug', 500, true)).toBe(500);
    expect(applyRouletteCoinsBonus('thug', 0, false)).toBe(0);
    expect(applyRouletteCoinsBonus('robber', 50, false)).toBe(50);

    // fighter: +15% hero XP
    expect(applyHeroXpBonus('assassin', 20)).toBe(23);
    expect(applyHeroXpBonus('assassin', 0)).toBe(0);
    expect(applyHeroXpBonus('robber', 20)).toBe(20);

    // mage: 15% chance +1 chat XP & +10% bonus XP
    expect(rollChatXpBonus('seer', () => 0.1)).toBe(1);
    expect(rollChatXpBonus('seer', () => 0.2)).toBe(0);
    expect(rollChatXpBonus('robber', () => 0.01)).toBe(0);
    expect(applyBonusXpPassive('seer', 20)).toBe(22);
    expect(applyBonusXpPassive('seer', 0)).toBe(0);
    expect(applyBonusXpPassive('robber', 20)).toBe(20);

    // ranger: +15% fishing coins/XP
    expect(applyFishingBonus('forest-ranger', 40)).toBe(46);
    expect(applyFishingBonus('forest-ranger', 0)).toBe(0);
    expect(applyFishingBonus('robber', 40)).toBe(40);
  });

  it('provides localized descriptions for all roles, tiers, and locales', () => {
    const roles: HeroRole[] = ['tank', 'assassin', 'fighter', 'mage', 'ranger'];
    const locales: SiteLocale[] = ['ru', 'en', 'uk'];
    for (const role of roles) {
      const desc = ROLE_PASSIVES[role];
      for (const locale of locales) {
        expect(desc.name[locale].length).toBeGreaterThan(0);
        expect(desc.nonCombat[locale].length).toBeGreaterThan(0);
        for (const tier of [1, 2, 3] as const) {
          expect(desc.combat1v1(tier, locale).length).toBeGreaterThan(0);
          expect(desc.combatRaid(tier, locale).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('triggers all 5 combat passives in 1v1 (runBattle & simulateDuel)', () => {
    const baseEnemy = { health: 200, attack: 20, defense: 20, speed: 1 };

    // tank: reflects damage via thorns
    const tankBattle = runBattle(
      { health: 300, attack: 15, defense: 10, speed: 0.8, passive: { role: 'tank', tier: 1 } },
      baseEnemy,
      () => 0.5,
    );
    expect(tankBattle.turns.some((t) => t.by === 'hero' && t.proc === 'thorns')).toBe(true);

    // assassin: crits when rng < critChance
    const assassinBattle = runBattle(
      { health: 200, attack: 20, defense: 5, speed: 1.2, passive: { role: 'assassin', tier: 2 } },
      baseEnemy,
      () => 0.05,
    );
    expect(assassinBattle.turns.some((t) => t.by === 'hero' && t.proc === 'crit')).toBe(true);

    // fighter: fury grows as HP drops
    const fighterBattle = runBattle(
      { health: 120, attack: 20, defense: 5, speed: 1, passive: { role: 'fighter', tier: 2 } },
      { health: 400, attack: 45, defense: 5, speed: 1 },
      () => 0.5,
    );
    expect(fighterBattle.turns.some((t) => t.by === 'hero' && t.proc === 'fury')).toBe(true);

    // mage: armor pierce deals more damage than without pierce
    const mageBattle = runBattle(
      { health: 200, attack: 20, defense: 5, speed: 1, passive: { role: 'mage', tier: 3 } },
      baseEnemy,
      () => 0.5,
    );
    const plainBattle = runBattle(
      { health: 200, attack: 20, defense: 5, speed: 1 },
      baseEnemy,
      () => 0.5,
    );
    expect(mageBattle.turns.some((t) => t.by === 'hero' && t.proc === 'pierce')).toBe(true);
    const firstMageDmg = mageBattle.turns.find((t) => t.by === 'hero')?.damage ?? 0;
    const firstPlainDmg = plainBattle.turns.find((t) => t.by === 'hero')?.damage ?? 0;
    expect(firstMageDmg).toBeGreaterThan(firstPlainDmg);

    // ranger: double shot triggers a follow-up proc='double'
    const rangerBattle = runBattle(
      { health: 200, attack: 20, defense: 5, speed: 1.2, passive: { role: 'ranger', tier: 2 } },
      baseEnemy,
      () => 0.05,
    );
    expect(rangerBattle.turns.some((t) => t.by === 'hero' && t.proc === 'double')).toBe(true);

    // duel preserves procs across swapped sides
    const duel = simulateDuel({ heroId: 'robber', level: 10 }, { heroId: 'seer', level: 15 }, () => 0.2);
    expect(duel.turns.some((t) => t.proc === 'thorns' || t.proc === 'pierce')).toBe(true);
  });

  it('triggers all 5 combat passives in Raid Boss', () => {
    const fighters = [
      { id: 'u1', heroId: 'golem', level: 50 }, // tank III (aura)
      { id: 'u2', heroId: 'reaper-man', level: 50 }, // assassin III (+crit)
      { id: 'u3', heroId: 'valkyrie', level: 50 }, // fighter III (phase fury)
      { id: 'u4', heroId: 'seer', level: 15 }, // mage II (flash every 4th hit)
      { id: 'u5', heroId: 'forest-ranger', level: 15 }, // ranger II (double shot)
    ];
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const fight = simulateRaidBoss(fighters, rng, 1, 'none');
    expect(fight.tankAura).toBe(0.08);
    expect(fight.hits.some((h) => h.proc === 'fury')).toBe(true);
    expect(fight.hits.some((h) => h.proc === 'flash')).toBe(true);
    expect(fight.hits.some((h) => h.proc === 'double')).toBe(true);
    expect(fight.stats[1]!.crits).toBeGreaterThan(0);
  });

  it('validates HeroXpGainPayload guard', () => {
    expect(isHeroXpGainPayload({ userId: 'u1', amount: 3 })).toBe(true);
    expect(isHeroXpGainPayload({ userId: 'u1', amount: 4, bonus: true })).toBe(true);
    expect(isHeroXpGainPayload({ userId: '', amount: 3 })).toBe(false);
    expect(isHeroXpGainPayload({ userId: 'u1', amount: 0 })).toBe(false);
    expect(isHeroXpGainPayload({ userId: 'u1', amount: 2, bonus: 'yes' })).toBe(false);
  });
});
