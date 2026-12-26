import { describe, expect, it } from 'vitest';
import { achievementLevel, findCategory, towerCounters } from '../../shared/achievements';
import { isPendingInviteOrNull, isPendingInvitePayload, isTowerFightPayload } from '../../shared/events';
import type { BattleSide } from '../../shared/tower';
import {
  countsForHelperStats,
  parseTowerArgs,
  partyFightsLeft,
  pickMercenaryHero,
  runPartyBattle,
  simulatePartyFight,
  TOWER_PARTY_CONFIG,
} from '../../shared/towerParty';

const fixedRng = (value = 0.5) => () => value;

describe('parseTowerArgs', () => {
  it('parses solo, party bot, party viewer, and invalid inputs', () => {
    expect(parseTowerArgs([])).toEqual({ kind: 'solo' });
    expect(parseTowerArgs(['party', 'bot'])).toEqual({ kind: 'party-bot' });
    expect(parseTowerArgs(['пати', 'бот'])).toEqual({ kind: 'party-bot' });
    expect(parseTowerArgs(['паті', 'найманець'])).toEqual({ kind: 'party-bot' });
    expect(parseTowerArgs(['party', '@LuckyFox'])).toEqual({ kind: 'party-viewer', login: 'luckyfox' });
    expect(parseTowerArgs(['coop', 'ally_99'])).toEqual({ kind: 'party-viewer', login: 'ally_99' });
    expect(parseTowerArgs(['party'])).toEqual({ kind: 'invalid' });
    expect(parseTowerArgs(['unknown'])).toEqual({ kind: 'invalid' });
    expect(parseTowerArgs(['party', '@a'])).toEqual({ kind: 'invalid' });
    expect(parseTowerArgs(['party', '@bad!nick'])).toEqual({ kind: 'invalid' });
  });
});

describe('partyFightsLeft and helper anti-abuse', () => {
  it('resets daily party limit on a new day', () => {
    expect(partyFightsLeft(0, '2026-12-26', '2026-12-26')).toBe(TOWER_PARTY_CONFIG.PARTY_FIGHTS_PER_DAY);
    expect(partyFightsLeft(1, '2026-12-26', '2026-12-26')).toBe(1);
    expect(partyFightsLeft(5, '2026-12-26', '2026-12-26')).toBe(0);
    expect(partyFightsLeft(2, '2026-12-25', '2026-12-26')).toBe(TOWER_PARTY_CONFIG.PARTY_FIGHTS_PER_DAY);
  });

  it('enforces max 1 counted help per host per day and max 3 total per day', () => {
    expect(countsForHelperStats(0, 0)).toBe(true);
    expect(countsForHelperStats(0, 2)).toBe(true);
    expect(countsForHelperStats(1, 1)).toBe(false);
    expect(countsForHelperStats(0, 3)).toBe(false);
  });

  it('picks a mercenary hero different from the host hero', () => {
    const merc = pickMercenaryHero('assassin', fixedRng(0));
    expect(merc.id).not.toBe('assassin');
    expect(merc.access).toBe('all');
  });
});

describe('runPartyBattle 2v1 mechanics', () => {
  it('directs single-target boss attacks to the solo Tank while alive', () => {
    const host: BattleSide = { health: 200, attack: 10, defense: 5, speed: 0.5, passive: { role: 'mage', tier: 1 } };
    const helper: BattleSide = { health: 300, attack: 10, defense: 10, speed: 0.5, passive: { role: 'tank', tier: 2 } };
    const boss: BattleSide = { health: 1000, attack: 25, defense: 5, speed: 1.0 };

    const battle = runPartyBattle(host, helper, boss, fixedRng(0.5));
    const singleBossHits = battle.turns.filter((t) => t.by === 'enemy' && !t.aoe);
    // Пока танк (helper) жив, одиночные удары босса идут строго в него
    expect(singleBossHits.length).toBeGreaterThan(2);
    expect(singleBossHits[0]?.target).toBe('helper');
    expect(singleBossHits[1]?.target).toBe('helper');
    // Должны быть и проки шипов танка, и AOE-размах на 3-м ходе босса
    expect(battle.turns.some((t) => t.by === 'helper' && t.proc === 'thorns')).toBe(true);
    expect(battle.turns.some((t) => t.by === 'enemy' && t.aoe && t.target === 'both')).toBe(true);
  });

  it('directs single-target boss attacks to host when host is the only Tank', () => {
    const host: BattleSide = { health: 300, attack: 10, defense: 10, speed: 0.5, passive: { role: 'tank', tier: 1 } };
    const helper: BattleSide = { health: 200, attack: 10, defense: 5, speed: 0.5, passive: { role: 'assassin', tier: 1 } };
    const boss: BattleSide = { health: 1000, attack: 25, defense: 5, speed: 1.0 };

    const battle = runPartyBattle(host, helper, boss, fixedRng(0.5));
    const singleBossHits = battle.turns.filter((t) => t.by === 'enemy' && !t.aoe);
    expect(singleBossHits[0]?.target).toBe('hero');
    expect(singleBossHits[1]?.target).toBe('hero');
    expect(battle.turns.some((t) => t.by === 'hero' && t.proc === 'thorns')).toBe(true);
  });

  it('alternates single-target boss hits when neither hero is a Tank, and continues after one falls', () => {
    const host: BattleSide = { health: 220, attack: 20, defense: 5, speed: 0.6, passive: { role: 'fighter', tier: 1 } };
    const helper: BattleSide = { health: 30, attack: 15, defense: 2, speed: 0.6, passive: { role: 'ranger', tier: 1 } };
    const boss: BattleSide = { health: 200, attack: 40, defense: 5, speed: 1.0 };

    const battle = runPartyBattle(host, helper, boss, fixedRng(0.05));
    const singleHits = battle.turns.filter((t) => t.by === 'enemy' && !t.aoe);
    expect(singleHits[0]?.target).toBe('hero');
    expect(singleHits[1]?.target).toBe('helper');
    // После падения helper, оставшийся host продолжает принимать удары и бить босса
    const afterHelperDied = battle.turns.filter((t) => t.helperHp === 0);
    expect(afterHelperDied.length).toBeGreaterThan(0);
    expect(battle.turns.some((t) => t.by === 'helper' && t.proc === 'double')).toBe(true);
  });

  it('handles boss dying to thorns on AOE and both heroes dying on AOE', () => {
    const tankHost: BattleSide = { health: 200, attack: 1, defense: 0, speed: 0.1, passive: { role: 'tank', tier: 3 } };
    const tankHelper: BattleSide = { health: 200, attack: 1, defense: 0, speed: 0.1, passive: { role: 'tank', tier: 3 } };
    const lowBoss: BattleSide = { health: 12, attack: 20, defense: 0, speed: 1.0 };
    const winByThorns = runPartyBattle(tankHost, tankHelper, lowBoss, fixedRng(0.5));
    expect(winByThorns.won).toBe(true);

    const fragileHost: BattleSide = { health: 10, attack: 1, defense: 0, speed: 0.1 };
    const fragileHelper: BattleSide = { health: 10, attack: 1, defense: 0, speed: 0.1 };
    const strongBoss: BattleSide = { health: 500, attack: 100, defense: 10, speed: 1.0 };
    const loss = runPartyBattle(fragileHost, fragileHelper, strongBoss, fixedRng(0.5));
    expect(loss.won).toBe(false);
    expect(loss.timedOut).toBe(false);
  });

  it('handles timeout when damage cannot finish within MAX_TURNS', () => {
    const tanky: BattleSide = { health: 10_000, attack: 1, defense: 100, speed: 1 };
    const boss: BattleSide = { health: 10_000, attack: 1, defense: 100, speed: 1 };
    const battle = runPartyBattle(tanky, tanky, boss, fixedRng(0.5));
    expect(battle.won).toBe(false);
    expect(battle.timedOut).toBe(true);
  });
});

describe('simulatePartyFight', () => {
  it('caps helper level at host level and applies 50% stat share', () => {
    const fight = simulatePartyFight(
      { heroId: 'assassin', level: 10 },
      { heroId: 'valkyrie', level: 50 },
      5,
      { id: 'none', name: 'None', description: '', hero: {}, enemy: {} },
      fixedRng(0.5),
    );
    expect(fight.helperEffectiveLevel).toBe(10);
    expect(fight.helperMaxHp).toBeGreaterThan(0);
    expect(fight.turns.length).toBeGreaterThan(0);
  });
});

describe('tower-helps achievement and invite/party payload guards', () => {
  it('registers tower-helps category and counters', () => {
    const cat = findCategory('tower-helps');
    expect(cat).toBeDefined();
    expect(cat?.thresholds).toEqual([1, 3, 10, 25, 50]);
    expect(achievementLevel(cat!.thresholds, 10)).toBe(3);
    expect(towerCounters(20, [], 7).towerHelps).toBe(7);
  });

  it('validates PendingInvitePayload and party TowerFightPayload', () => {
    const invite = {
      id: 1,
      kind: 'tower-party',
      from: 'Host',
      to: 'Helper',
      expiresAt: Date.now() + 60_000,
      durationMs: 60_000,
      command: '!accept',
      floor: 50,
    };
    expect(isPendingInvitePayload(invite)).toBe(true);
    expect(isPendingInviteOrNull(null)).toBe(true);
    expect(isPendingInvitePayload({ ...invite, kind: 'unknown' })).toBe(false);

    const partyPayload = {
      id: 10,
      mode: 'party',
      userId: 'u1',
      displayName: 'Host + Helper',
      heroId: 'assassin',
      level: 20,
      floor: 25,
      won: true,
      hero: { name: 'Assassin', maxHp: 200 },
      helper: {
        name: 'Helper',
        heroId: 'valkyrie',
        spriteId: 'valkyrie/lv15',
        level: 20,
        maxHp: 120,
        tint: null,
      },
      enemy: { kind: 'boss', spriteId: 'maya_leader', name: 'Maya Leader', maxHp: 400, tint: null },
      turns: [],
      bonus: 'none',
      queued: [],
    };
    expect(isTowerFightPayload(partyPayload)).toBe(true);
  });
});
