import { describe, expect, it } from 'vitest';
import { BOSSES, getBossById } from '../../shared/bosses';
import { COMBAT_ANIMS, animDurationMs, combatSheet } from '../../shared/combat';
import { HEROES } from '../../shared/heroes';
import {
  BOSS_FLOORS,
  TOWER_CONFIG,
  TOWER_FLOORS,
  TURN_MS,
  INTRO_MS,
  applyHeroXp,
  attemptsLeft,
  dayKey,
  enemyStats,
  floorCoins,
  floorXp,
  fightDurationMs,
  fruitPrice,
  getEnemy,
  heroName,
  heroXpToNext,
  isAct2Floor,
  isBossFloor,
  isTowerConqueror,
  lossXp,
  overflowAccountXp,
  simulateFight,
} from '../../shared/tower';
import { BONUS_PERIOD_DAYS, TOWER_BONUSES, currentBonus, getBonusById, nextBonusChange } from '../../shared/towerBonus';

const heroId = HEROES[0]!.id;
// Бонус без эффектов, чтобы бой не зависел от календаря
const neutral = { id: 'fury' as const, title: '-', description: '-', hero: {}, enemy: {} };
const mid = () => 0.5;

describe('башня: этажи и боссы', () => {
  it('башня кончается на последнем боссе (100 этажей, 20 боссов)', () => {
    expect(TOWER_FLOORS).toBe(100);
    expect(Object.keys(BOSS_FLOORS)).toHaveLength(20);
    expect(BOSS_FLOORS[95]).toBe('nordic_leader');
    expect(BOSS_FLOORS[100]).toBe('devil_leader');
    expect(isAct2Floor(45)).toBe(false);
    expect(isAct2Floor(46)).toBe(true);
    expect(isTowerConqueror(99)).toBe(false);
    expect(isTowerConqueror(100)).toBe(true);
  });

  it('босс-этажи считаются через каждые BOSS_EVERY этажей', () => {
    expect(isBossFloor(5)).toBe(true);
    expect(isBossFloor(10)).toBe(true);
    expect(isBossFloor(4)).toBe(false);
    expect(isBossFloor(0)).toBe(false);
    expect(isBossFloor(-5)).toBe(false);
  });

  it('каждый босс-этаж из таблицы есть в каталоге боссов', () => {
    for (const [floor, id] of Object.entries(BOSS_FLOORS)) {
      expect(isBossFloor(Number(floor))).toBe(true);
      expect(getBossById(id)).toBeDefined();
    }
  });

  it('id боссов не повторяются', () => {
    expect(new Set(BOSSES.map((boss) => boss.id)).size).toBe(BOSSES.length);
    expect(getBossById('нет такого')).toBeUndefined();
  });

  it('на босс-этаже стоит босс, на остальных герой с оттенком', () => {
    const boss = getEnemy(5);
    expect(boss.kind).toBe('boss');
    expect(boss.spriteId).toBe('pirate_zombie');
    expect(boss.tint).toBeNull();

    const hero = getEnemy(1);
    expect(hero.kind).toBe('hero');
    expect(hero.tint).not.toBeNull();
    expect(HEROES.map((h) => h.id)).toContain(hero.spriteId);
  });

  it('этаж, которого нет в таблице боссов, получает обычного соперника', () => {
    expect(getEnemy(7).kind).toBe('hero');
    expect(getEnemy(7).passive).toBeUndefined();
  });

  it('2-й акт (46–100): эволюционные враги в lv15/lv50 с пассивками II/III и усиленные боссы', () => {
    const act1 = getEnemy(12);
    expect(act1.kind).toBe('hero');
    expect(act1.spriteId).not.toContain('/');

    const act2Early = getEnemy(46);
    expect(act2Early.kind).toBe('hero');
    expect(act2Early.spriteId).toMatch(/\/lv15$/);
    expect(act2Early.passive?.tier).toBe(2);

    const act2Late = getEnemy(76);
    expect(act2Late.kind).toBe('hero');
    expect(act2Late.spriteId).toMatch(/\/lv50$/);
    expect(act2Late.passive?.tier).toBe(3);

    expect(getEnemy(50).name).toBe('Elite Pirate Zombie');
    expect(getEnemy(95).name).toBe('Elite Nordic Leader');
    expect(getEnemy(100).name).toBe('Nightmare Devil Leader');
  });
});

describe('башня: статы врагов', () => {
  it('с этажом враг сильнее (сравниваем этажи одного типа: обычный с обычным, босс с боссом)', () => {
    for (let floor = 1; floor + TOWER_CONFIG.BOSS_EVERY <= TOWER_FLOORS; floor++) {
      const a = enemyStats(floor);
      const b = enemyStats(floor + TOWER_CONFIG.BOSS_EVERY);
      expect(b.attack).toBeGreaterThan(a.attack);
      expect(b.defense).toBeGreaterThan(a.defense);
    }
  });

  it('босс сильнее обычного врага того же этажа', () => {
    const boss = enemyStats(10);
    const normal = enemyStats(9);
    expect(boss.health).toBeGreaterThan(normal.health);
    expect(boss.attack).toBeGreaterThan(normal.attack);
  });

  it('скорость врага постоянная', () => {
    expect(enemyStats(1).speed).toBe(enemyStats(45).speed);
  });
});

describe('башня: бой', () => {
  it('тот же rng даёт тот же бой', () => {
    expect(simulateFight(heroId, 10, 5, neutral, mid)).toEqual(simulateFight(heroId, 10, 5, neutral, mid));
  });

  it('с rng 0.5 разброс сходится в середину: у убийцы без крита все удары равны', () => {
    const fight = simulateFight('thug', 10, 3, neutral, mid);
    const hits = fight.turns.filter((turn) => turn.by === 'hero').map((turn) => turn.damage);
    expect(hits.length).toBeGreaterThan(0);
    expect(new Set(hits).size).toBe(1);
    expect(hits[0]).toBeGreaterThanOrEqual(1);
  });

  it('здоровье в ходах не растёт и не уходит ниже нуля', () => {
    const fight = simulateFight(heroId, 10, 8, neutral, Math.random);
    let heroHp = fight.heroMaxHp;
    let enemyHp = fight.enemyMaxHp;
    for (const turn of fight.turns) {
      expect(turn.heroHp).toBeLessThanOrEqual(heroHp);
      expect(turn.enemyHp).toBeLessThanOrEqual(enemyHp);
      expect(turn.heroHp).toBeGreaterThanOrEqual(0);
      expect(turn.enemyHp).toBeGreaterThanOrEqual(0);
      heroHp = turn.heroHp;
      enemyHp = turn.enemyHp;
    }
  });

  it('исход совпадает с последним ходом', () => {
    const fight = simulateFight(heroId, 10, 8, neutral, mid);
    const last = fight.turns.at(-1)!;
    if (fight.won) {
      expect(last.by).toBe('hero');
      expect(last.enemyHp).toBe(0);
    } else {
      expect(last.by).toBe('enemy');
      expect(last.heroHp).toBe(0);
    }
  });

  it('сильный герой выигрывает первый этаж, слабый проигрывает последний', () => {
    expect(simulateFight(heroId, 50, 1, neutral, mid).won).toBe(true);
    expect(simulateFight(heroId, 1, TOWER_FLOORS, neutral, mid).won).toBe(false);
  });

  it('в отчёте записан id бонуса, по которому шёл бой', () => {
    expect(simulateFight(heroId, 10, 1, neutral, mid).bonus).toBe('fury');
  });

  it('бонус героя повышает его здоровье, бонус врага понижает здоровье врага', () => {
    const base = simulateFight(heroId, 10, 5, neutral, mid);
    const vigor = simulateFight(heroId, 10, 5, getBonusById('vigor')!, mid);
    const weak = simulateFight(heroId, 10, 5, getBonusById('weak-foes')!, mid);
    expect(vigor.heroMaxHp).toBeGreaterThan(base.heroMaxHp);
    expect(weak.enemyMaxHp).toBeLessThan(base.enemyMaxHp);
  });

  it('без заданного бонуса берётся бонус дня', () => {
    expect(TOWER_BONUSES.map((b) => b.id)).toContain(simulateFight(heroId, 10, 1).bonus);
  });

  it('возвышение базового героя повышает его HP и боеспособность в башне', () => {
    const plain = simulateFight('assassin', 50, 80, neutral, mid, 0);
    const ascended = simulateFight('assassin', 50, 80, neutral, mid, 2);
    expect(ascended.heroMaxHp).toBeGreaterThan(plain.heroMaxHp);
    expect(plain.won).toBe(false);
    expect(ascended.won).toBe(true);
  });
});

describe('башня: награды и опыт', () => {
  it('награда и цены считаются по формулам, а 100-й этаж даёт финальный куш', () => {
    expect(floorCoins(1)).toBe(28);
    expect(floorCoins(99)).toBe(20 + 8 * 99);
    expect(floorCoins(100)).toBe(TOWER_CONFIG.FINAL_FLOOR_COINS);
    expect(floorXp(1)).toBe(13);
    expect(fruitPrice(3)).toBe(600);
    expect(heroXpToNext(2)).toBe(100);
  });

  it('overflowAccountXp конвертирует 25% опыта героя на Lv 50 в XP аккаунта', () => {
    expect(overflowAccountXp(200, false)).toBe(0);
    expect(overflowAccountXp(0, true)).toBe(0);
    expect(overflowAccountXp(200, true)).toBe(50);
    expect(overflowAccountXp(1, true)).toBe(1);
  });

  it('за поражение треть опыта, но не меньше 1', () => {
    expect(lossXp(1)).toBe(4);
    expect(lossXp(0)).toBeGreaterThanOrEqual(1);
  });

  it('applyHeroXp: накапливает, не дотянув до порога', () => {
    expect(applyHeroXp(1, 0, 49, 10)).toEqual({ level: 1, xp: 49, levelsGained: 0 });
  });

  it('applyHeroXp: берёт уровень и переносит остаток', () => {
    expect(applyHeroXp(1, 0, 60, 10)).toEqual({ level: 2, xp: 10, levelsGained: 1 });
  });

  it('applyHeroXp: перескакивает несколько уровней', () => {
    expect(applyHeroXp(1, 0, 150, 10)).toEqual({ level: 3, xp: 0, levelsGained: 2 });
  });

  it('applyHeroXp: на максимуме уровень не растёт, опыт обнуляется', () => {
    expect(applyHeroXp(9, 0, 10_000, 10)).toEqual({ level: 10, xp: 0, levelsGained: 1 });
    expect(applyHeroXp(10, 0, 500, 10)).toEqual({ level: 10, xp: 0, levelsGained: 0 });
  });
});

describe('башня: попытки и тайминги', () => {
  it('ключ дня — местная дата с нулями', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('попытки тратятся в течение дня и сбрасываются на следующий', () => {
    expect(attemptsLeft(2, '2026-01-05', '2026-01-05')).toBe(TOWER_CONFIG.ATTEMPTS_PER_DAY - 2);
    expect(attemptsLeft(4, '2026-01-04', '2026-01-05')).toBe(TOWER_CONFIG.ATTEMPTS_PER_DAY);
    expect(attemptsLeft(99, '2026-01-05', '2026-01-05')).toBe(0);
  });

  it('без указанного дня берётся сегодня', () => {
    expect(attemptsLeft(1, dayKey())).toBe(TOWER_CONFIG.ATTEMPTS_PER_DAY - 1);
  });

  it('длительность боя складывается из вступления, ходов и паузы', () => {
    expect(fightDurationMs(0)).toBe(INTRO_MS + TOWER_CONFIG.END_PAUSE_MS);
    expect(fightDurationMs(3)).toBe(INTRO_MS + 3 * TURN_MS + TOWER_CONFIG.END_PAUSE_MS);
  });

  it('имя героя берётся из каталога', () => {
    expect(heroName(heroId)).toBe(HEROES[0]!.name);
  });
});

describe('бонус башни', () => {
  const start = new Date(2026, 0, 1);

  it('бонус один и тот же весь период и меняется на границе', () => {
    // Ищем первую смену бонуса, дальше проверяем длину периода
    let day = new Date(start);
    while (currentBonus(day).id === currentBonus(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)).id) {
      day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    }
    const first = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    for (let i = 0; i < BONUS_PERIOD_DAYS; i++) {
      const d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
      expect(currentBonus(d).id).toBe(currentBonus(first).id);
    }
    const after = new Date(first.getFullYear(), first.getMonth(), first.getDate() + BONUS_PERIOD_DAYS);
    expect(currentBonus(after).id).not.toBe(currentBonus(first).id);
  });

  it('за полный круг показываются все бонусы по разу', () => {
    const seen = new Set<string>();
    for (let i = 0; i < TOWER_BONUSES.length * BONUS_PERIOD_DAYS; i++) {
      seen.add(currentBonus(new Date(2026, 0, 1 + i)).id);
    }
    expect(seen.size).toBe(TOWER_BONUSES.length);
  });

  it('время внутри суток бонус не меняет', () => {
    expect(currentBonus(new Date(2026, 0, 10, 0, 0, 1)).id).toBe(currentBonus(new Date(2026, 0, 10, 23, 59, 59)).id);
  });

  it('nextBonusChange: местная полночь, после неё бонус другой, до неё тот же', () => {
    const now = new Date(2026, 2, 14, 15, 30);
    const next = nextBonusChange(now);
    expect(next.getTime()).toBeGreaterThan(now.getTime());
    expect(next.getHours()).toBe(0);
    expect(next.getMinutes()).toBe(0);
    expect(currentBonus(next).id).not.toBe(currentBonus(now).id);
    expect(currentBonus(new Date(next.getTime() - 1000)).id).toBe(currentBonus(now).id);
  });

  it('getBonusById находит бонус и не находит чужой', () => {
    expect(getBonusById('hunt')?.hero.speed).toBe(1.1);
    expect(getBonusById('нет')).toBeUndefined();
  });

  it('у каждого бонуса есть хотя бы один эффект', () => {
    for (const bonus of TOWER_BONUSES) {
      expect(Object.keys(bonus.hero).length + Object.keys(bonus.enemy).length).toBeGreaterThan(0);
    }
  });
});

describe('анимации боя', () => {
  it('путь к листу без ведущего слеша, в папке своего типа', () => {
    expect(combatSheet('heroes', 'tuk', 'idle').path).toBe('assets/heroes/tuk/idle.webp');
    expect(combatSheet('bosses', 'squidman', 'dying').path).toBe('assets/bosses/squidman/dying.webp');
  });

  it('зациклены только спокойные анимации', () => {
    const looped = COMBAT_ANIMS.filter((anim) => combatSheet('heroes', 'x', anim).repeat);
    expect(looped).toEqual(['idle', 'walking', 'running']);
  });

  it('сетка листа вмещает все кадры', () => {
    for (const anim of COMBAT_ANIMS) {
      const sheet = combatSheet('heroes', 'x', anim);
      expect(sheet.columns * sheet.rows).toBeGreaterThanOrEqual(sheet.frames);
    }
  });

  it('длительность — кадры на частоту, в миллисекундах', () => {
    expect(animDurationMs('idle')).toBe(1333);
    expect(animDurationMs('attacking')).toBe(357);
    expect(animDurationMs('dying')).toBe(500);
  });
});
