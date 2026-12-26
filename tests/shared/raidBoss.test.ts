import { describe, expect, it } from 'vitest';
import { HEROES } from '../../shared/heroes';
import {
  RAID_BOSS_CONFIG,
  RAID_BOSS_MODIFIERS,
  RAID_BOSS_SMALL_SQUAD_BUFF,
  batchRaidBossHits,
  fighterDps,
  getRaidBossModifier,
  isRaidBossModifierId,
  isSmallSquadCount,
  pickRaidBoss,
  pickRaidBossLevelUps,
  raidBossLoad,
  raidBossPhase,
  raidBossMaxHp,
  resolveRaidBossEffects,
  rollRaidBossPower,
  raidBossPot,
  raidBossGains,
  raidBossTimerStatus,
  raidBossRewards,
  simulateRaidBoss,
  type RaidBossFighter,
} from '../../shared/raidBoss';

// Детерминированный rng, чтобы балансовые проверки не мигали
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const squad = (count: number): RaidBossFighter[] =>
  Array.from({ length: count }, (_, index) => ({ id: `u${index}`, heroId: HEROES[index % HEROES.length]!.id }));

const winRate = (count: number, runs = 60): number => {
  let wins = 0;
  for (let run = 0; run < runs; run += 1) {
    const rng = seeded(run + 1);
    if (simulateRaidBoss(squad(count), rng, rollRaidBossPower(rng)).won) wins += 1;
  }
  return wins / runs;
};

describe('HP босса', () => {
  it('растёт с числом бойцов, а на одного бойца приходится меньше', () => {
    const small = raidBossMaxHp(squad(3));
    const large = raidBossMaxHp(squad(30));
    expect(large).toBeGreaterThan(small);
    expect(large / 30).toBeLessThan(small / 3);
  });

  it('нагрузка падает к полу: одиночка проигрывает, огромный рейд не влетает за секунды', () => {
    expect(raidBossLoad(1)).toBeGreaterThan(1);
    expect(raidBossLoad(2)).toBeCloseTo(RAID_BOSS_CONFIG.HP_FLOOR + RAID_BOSS_CONFIG.HP_SQUAD / 2, 5);
    expect(raidBossLoad(300)).toBeCloseTo(RAID_BOSS_CONFIG.HP_FLOOR, 1);
    expect(raidBossLoad(0)).toBe(raidBossLoad(1));
  });

  it('без бойцов HP нет', () => {
    expect(raidBossMaxHp([])).toBe(0);
  });

  it('у каждого героя есть урон в секунду', () => {
    for (const hero of HEROES) expect(fighterDps(hero.id)).toBeGreaterThan(0);
  });
});

describe('бой', () => {
  it('одинаковый rng даёт одинаковый бой', () => {
    const a = simulateRaidBoss(squad(5), seeded(7));
    const b = simulateRaidBoss(squad(5), seeded(7));
    expect(a).toEqual(b);
  });

  it('удары идут по времени, HP только падает и не уходит ниже нуля', () => {
    const fight = simulateRaidBoss(squad(8), seeded(3));
    let prevT = 0;
    let prevHp = fight.maxHp;
    for (const hit of fight.hits) {
      expect(hit.t).toBeGreaterThanOrEqual(prevT);
      expect(hit.bossHp).toBeLessThan(prevHp);
      expect(hit.bossHp).toBeGreaterThanOrEqual(0);
      prevT = hit.t;
      prevHp = hit.bossHp;
    }
  });

  it('победа: последний удар обнуляет HP, у победы есть автор, бой короче таймера', () => {
    const fight = simulateRaidBoss(squad(10), seeded(5));
    expect(fight.won).toBe(true);
    expect(fight.hits[fight.hits.length - 1]!.bossHp).toBe(0);
    expect(fight.lastHit).toBe(fight.hits[fight.hits.length - 1]!.fighter);
    expect(fight.durationMs).toBeLessThan(RAID_BOSS_CONFIG.FIGHT_MS);
  });

  it('поражение: бой идёт весь таймер и последнего удара нет', () => {
    const fight = simulateRaidBoss(squad(1), seeded(2));
    expect(fight.won).toBe(false);
    expect(fight.lastHit).toBeNull();
    expect(fight.durationMs).toBe(RAID_BOSS_CONFIG.FIGHT_MS);
    expect(fight.hits.length).toBeGreaterThan(0);
  });

  it('статистика бойцов сходится с ударами, mvp - тот, кто нанёс больше всех', () => {
    const fight = simulateRaidBoss(squad(6), seeded(11));
    const total = fight.stats.reduce((sum, own) => sum + own.damage, 0);
    expect(total).toBe(fight.hits.reduce((sum, hit) => sum + hit.damage, 0));
    const best = Math.max(...fight.stats.map((own) => own.damage));
    expect(fight.stats[fight.mvp!]!.damage).toBe(best);
    expect(fight.firstHit).toBe(fight.hits[0]!.fighter);
  });

  it('крит бьёт сильнее обычного удара', () => {
    const fight = simulateRaidBoss(squad(10), seeded(9));
    const crits = fight.hits.filter((hit) => hit.crit);
    const normal = fight.hits.filter((hit) => !hit.crit);
    expect(crits.length).toBeGreaterThan(0);
    const avg = (hits: typeof crits) => hits.reduce((sum, hit) => sum + hit.damage, 0) / hits.length;
    expect(avg(crits)).toBeGreaterThan(avg(normal) * 1.5);
  });

  it('без бойцов боя нет: ни ударов, ни победителя', () => {
    const fight = simulateRaidBoss([], seeded(1));
    expect(fight.hits).toEqual([]);
    expect(fight.mvp).toBeNull();
    expect(fight.firstHit).toBeNull();
  });
});

describe('баланс: хватит ли отряда', () => {
  it('один боец не побеждает никогда', () => {
    expect(winRate(1)).toBe(0);
  });

  it('двое с баффом малого отряда чаще побеждают (~50–75%), трое-четверо уверенно, большой отряд всегда', () => {
    const duo = winRate(2, 200);
    expect(duo).toBeGreaterThan(0.45);
    expect(duo).toBeLessThan(0.8);
    expect(winRate(3, 200)).toBeGreaterThan(0.8);
    expect(winRate(4, 200)).toBeGreaterThan(0.8);
    expect(winRate(6, 200)).toBeGreaterThan(0.95);
    expect(winRate(10, 200)).toBe(1);
  });

  it('сила босса бросается в заданных пределах и растит HP', () => {
    const { POWER_MIN, POWER_MAX } = RAID_BOSS_CONFIG;
    expect(rollRaidBossPower(() => 0)).toBeCloseTo(POWER_MIN, 10);
    expect(rollRaidBossPower(() => 0.999999)).toBeCloseTo(POWER_MAX, 4);
    expect(raidBossMaxHp(squad(5), POWER_MAX)).toBeGreaterThan(raidBossMaxHp(squad(5), POWER_MIN));
  });

  it('большой рейд не сносит босса мгновенно', () => {
    const fight = simulateRaidBoss(squad(300), seeded(4));
    expect(fight.won).toBe(true);
    expect(fight.durationMs).toBeGreaterThan(RAID_BOSS_CONFIG.FIGHT_MS * 0.3);
  });
});

describe('банк и награды', () => {
  it('банк растёт с числом бойцов и упирается в потолок', () => {
    expect(raidBossPot(3)).toBe(150 + 70 * 3);
    expect(raidBossPot(1000)).toBe(RAID_BOSS_CONFIG.POT_CAP);
    expect(raidBossPot(-5)).toBe(RAID_BOSS_CONFIG.POT_BASE);
  });

  it('победа: 70% поровну и 30% по урону, сумма не больше банка', () => {
    const stats = [
      { hits: 10, damage: 300, crits: 1 },
      { hits: 10, damage: 100, crits: 0 },
      { hits: 10, damage: 100, crits: 0 },
    ];
    const rewards = raidBossRewards(stats, true, 1);
    const pot = raidBossPot(3);
    expect(rewards[0]!.coins).toBeGreaterThan(rewards[1]!.coins);
    expect(rewards[1]!.coins).toBe(rewards[2]!.coins);
    expect(rewards.reduce((sum, reward) => sum + reward.coins, 0)).toBeLessThanOrEqual(pot);
    // Даже слабейший получает больше половины среднего
    expect(rewards[1]!.coins).toBeGreaterThan(pot / 3 / 2);
  });

  it('последний удар даёт опыт аккаунту сверху, опыт героя у всех одинаков', () => {
    const stats = [
      { hits: 5, damage: 50, crits: 0 },
      { hits: 5, damage: 50, crits: 0 },
    ];
    const [first, second] = raidBossRewards(stats, true, 0);
    expect(first!.viewerXp).toBe(RAID_BOSS_CONFIG.VIEWER_XP_WIN + RAID_BOSS_CONFIG.LAST_HIT_XP);
    expect(second!.viewerXp).toBe(RAID_BOSS_CONFIG.VIEWER_XP_WIN);
    expect(first!.heroXp).toBe(second!.heroXp);
  });

  it('поражение: четверть банка поровну и мало опыта', () => {
    const stats = [
      { hits: 5, damage: 80, crits: 0 },
      { hits: 5, damage: 20, crits: 0 },
    ];
    const rewards = raidBossRewards(stats, false, null);
    expect(rewards[0]!.coins).toBe(rewards[1]!.coins);
    expect(rewards[0]!.coins).toBe(Math.floor((raidBossPot(2) * RAID_BOSS_CONFIG.DEFEAT_SHARE) / 2));
    expect(rewards[0]!.viewerXp).toBe(RAID_BOSS_CONFIG.VIEWER_XP_LOSS);
    expect(rewards[0]!.heroXp).toBe(RAID_BOSS_CONFIG.HERO_XP_LOSS);
  });

  it('если урона нет совсем, победа делит только равную часть', () => {
    const rewards = raidBossRewards([{ hits: 0, damage: 0, crits: 0 }], true, null);
    expect(rewards[0]!.coins).toBe(Math.floor(raidBossPot(1) * RAID_BOSS_CONFIG.EQUAL_SHARE));
    expect(raidBossRewards([], true, null)).toEqual([]);
  });
});

describe('пачки ударов', () => {
  it('удары режутся по секундам, порядок и время внутри секунды сохраняются', () => {
    const fight = simulateRaidBoss(squad(4), seeded(8));
    const batches = batchRaidBossHits(fight);
    expect(batches.reduce((sum, batch) => sum + batch.hits.length, 0)).toBe(fight.hits.length);
    for (const batch of batches) {
      expect(batch.atMs % RAID_BOSS_CONFIG.BATCH_MS).toBe(0);
      for (const hit of batch.hits) {
        expect(hit.at).toBeGreaterThanOrEqual(0);
        expect(hit.at).toBeLessThan(RAID_BOSS_CONFIG.BATCH_MS);
        expect(hit.t).toBe(batch.atMs + hit.at);
      }
      expect(batch.bossHp).toBe(batch.hits[batch.hits.length - 1]!.bossHp);
    }
    const starts = batches.map((batch) => batch.atMs);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
  });

  it('без ударов пачек нет', () => {
    expect(batchRaidBossHits(simulateRaidBoss([], seeded(1)))).toEqual([]);
  });
});

describe('выбор босса', () => {
  it('берёт босса каталога по rng', () => {
    expect(pickRaidBoss(() => 0).id).toBe('pirate_zombie');
    expect(pickRaidBoss(() => 0.9999).id).toBe('devil_leader');
  });
});

describe('фазы босса', () => {
  it('меняются на двух третях и трети HP', () => {
    expect(raidBossPhase(1000, 1000)).toBe(0);
    expect(raidBossPhase(700, 1000)).toBe(0);
    expect(raidBossPhase(600, 1000)).toBe(1);
    expect(raidBossPhase(400, 1000)).toBe(1);
    expect(raidBossPhase(300, 1000)).toBe(2);
    expect(raidBossPhase(0, 1000)).toBe(2);
    expect(raidBossPhase(5, 0)).toBe(0);
  });
});

describe('raidBossGains', () => {
  const stats = [
    { hits: 10, damage: 500, crits: 2 },
    { hits: 10, damage: 900, crits: 1 },
    { hits: 8, damage: 300, crits: 0 },
  ];

  it('победа: первый вступивший, добивший и MVP получают свои отметки, отряд из трёх - малый', () => {
    const gains = raidBossGains({ won: true, stats, lastHit: 2, mvp: 1 });
    expect(gains.map((g) => g.firstBloods)).toEqual([1, 0, 0]);
    expect(gains.map((g) => g.lastHits)).toEqual([0, 0, 1]);
    expect(gains.map((g) => g.mvps)).toEqual([0, 1, 0]);
    expect(gains.map((g) => g.crits)).toEqual([2, 1, 0]);
    expect(gains.every((g) => g.fights === 1 && g.wins === 1 && g.smallWins === 1)).toBe(true);
  });

  it('поражение: бой засчитан, но побед, добивания, MVP и малого отряда нет', () => {
    const gains = raidBossGains({ won: false, stats, lastHit: null, mvp: 1 });
    expect(gains.every((g) => g.fights === 1 && g.wins === 0 && g.lastHits === 0 && g.mvps === 0 && g.smallWins === 0)).toBe(true);
    expect(gains[0]?.firstBloods).toBe(1);
  });

  it('победа большим отрядом не малая', () => {
    const big = Array.from({ length: 4 }, () => ({ hits: 5, damage: 100, crits: 0 }));
    expect(raidBossGains({ won: true, stats: big, lastHit: 0, mvp: 0 }).some((g) => g.smallWins > 0)).toBe(false);
  });
});

describe('raidBossTimerStatus', () => {
  const base = {
    enabled: true,
    available: true,
    streamStartedAt: '2026-12-01T10:00:00.000Z',
    timerFor: null,
    afterMs: RAID_BOSS_CONFIG.TIMER_AFTER_MS,
  };

  it('таймер по умолчанию срабатывает через 1 час эфира', () => {
    expect(RAID_BOSS_CONFIG.TIMER_AFTER_MS).toBe(3_600_000);
  });

  it('тумблер выключен - off, что бы ни было с эфиром', () => {
    expect(raidBossTimerStatus({ ...base, enabled: false })).toEqual({ state: 'off' });
  });

  it('таймер не работает в этом процессе - unavailable', () => {
    expect(raidBossTimerStatus({ ...base, available: false })).toEqual({ state: 'unavailable' });
  });

  it('эфира нет - offline', () => {
    expect(raidBossTimerStatus({ ...base, streamStartedAt: null })).toEqual({ state: 'offline' });
    expect(raidBossTimerStatus({ ...base, streamStartedAt: 'не дата' })).toEqual({ state: 'offline' });
  });

  it('эфир идёт - ждёт, босс выйдет через afterMs после старта', () => {
    expect(raidBossTimerStatus(base)).toEqual({ state: 'waiting', fireAt: Date.parse(base.streamStartedAt) + 3_600_000 });
  });

  it('за этот стрим босс уже был - fired, а за новый стрим снова ждёт', () => {
    expect(raidBossTimerStatus({ ...base, timerFor: base.streamStartedAt })).toEqual({ state: 'fired' });
    expect(raidBossTimerStatus({ ...base, timerFor: '2026-11-30T10:00:00.000Z' }).state).toBe('waiting');
  });
});

describe('pickRaidBossLevelUps', () => {
  it('ставит MVP первым, затем по убыванию нового уровня и режет до лимита', () => {
    const entries = [
      { userId: 'u1', to: 4 },
      { userId: 'u2', to: 9 },
      { userId: 'u3', to: 3 },
      { userId: 'u4', to: 7 },
    ];
    expect(pickRaidBossLevelUps(entries, 2, 'u3').map((e) => e.userId)).toEqual(['u3', 'u2']);
    expect(pickRaidBossLevelUps(entries, 2, null).map((e) => e.userId)).toEqual(['u2', 'u4']);
    expect(pickRaidBossLevelUps(entries, 0, 'u3')).toEqual([]);
  });
});

describe('модификаторы рейд-босса и малый отряд', () => {
  it('проверяет id модификаторов и возвращает обычный по умолчанию', () => {
    for (const mod of RAID_BOSS_MODIFIERS) {
      expect(isRaidBossModifierId(mod.id)).toBe(true);
      expect(getRaidBossModifier(mod.id).id).toBe(mod.id);
    }
    expect(isRaidBossModifierId('unknown')).toBe(false);
    expect(isRaidBossModifierId(123)).toBe(false);
    expect(getRaidBossModifier('unknown').id).toBe('none');
    expect(getRaidBossModifier(null).id).toBe('none');
  });

  it('авто-бафф малого отряда действует только при 2–3 бойцах и складывается с ручным модификатором', () => {
    expect(isSmallSquadCount(1)).toBe(false);
    expect(isSmallSquadCount(2)).toBe(true);
    expect(isSmallSquadCount(3)).toBe(true);
    expect(isSmallSquadCount(4)).toBe(false);

    const duoFestive = resolveRaidBossEffects(2, 'festive');
    expect(duoFestive.smallSquad).toBe(true);
    expect(duoFestive.attack).toBeCloseTo(RAID_BOSS_SMALL_SQUAD_BUFF.attack * 1.1, 5);
    expect(duoFestive.pot).toBe(1.3);

    const largeNone = resolveRaidBossEffects(6, 'none');
    expect(largeNone.smallSquad).toBe(false);
    expect(largeNone.attack).toBe(1);
    expect(largeNone.speed).toBe(1);
    expect(largeNone.critChance).toBe(RAID_BOSS_CONFIG.CRIT_CHANCE);
    expect(largeNone.bossHp).toBe(1);
    expect(largeNone.pot).toBe(1);
  });

  it('модификаторы реально меняют HP, банк, число ударов и криты', () => {
    const fighters = squad(5);
    expect(raidBossMaxHp(fighters, 1, 'bounty')).toBeGreaterThan(raidBossMaxHp(fighters, 1, 'none'));
    expect(raidBossPot(5, 'bounty')).toBeGreaterThan(raidBossPot(5, 'festive'));
    expect(raidBossPot(5, 'festive')).toBeGreaterThan(raidBossPot(5, 'none'));

    const stats = [{ hits: 10, damage: 100, crits: 1 }];
    expect(raidBossRewards(stats, true, 0, 'festive')[0]!.coins).toBeGreaterThan(
      raidBossRewards(stats, true, 0, 'none')[0]!.coins,
    );

    const normal = simulateRaidBoss(squad(2), seeded(42), 1.5, 'none');
    const haste = simulateRaidBoss(squad(2), seeded(42), 1.5, 'haste');
    expect(haste.hits.length).toBeGreaterThan(normal.hits.length);

    const critStorm = simulateRaidBoss(squad(2), seeded(42), 1.5, 'crit-storm');
    const normalCrits = normal.hits.filter((h) => h.crit).length;
    const stormCrits = critStorm.hits.filter((h) => h.crit).length;
    expect(stormCrits).toBeGreaterThan(normalCrits);
  });
});
