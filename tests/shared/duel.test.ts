import { describe, expect, it } from 'vitest';
import { HEROES, getHeroStats } from '../../shared/heroes';
import {
  DUEL_CONFIG,
  DUEL_TITLES,
  botFightMoney,
  botFightXp,
  botFightsLeft,
  botLevel,
  countsForStats,
  duelPot,
  duelTitleOf,
  fightSides,
  isDuelableLogin,
  nextBotStreak,
  parseDuelTarget,
  simulateBotDuel,
  simulateDuel,
} from '../../shared/duel';
import { simulateFight } from '../../shared/tower';
import { ACHIEVEMENT_CATEGORIES, type EarnedAchievement } from '../../shared/achievements';

const heroId = HEROES[0]!.id;
const otherId = HEROES[1]!.id;
// Детерминированный источник: возвращает числа по кругу
const seq = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};
const mid = () => 0.5;

describe('дуэль: деньги и лимиты', () => {
  it('банк дуэли - две ставки', () => {
    expect(duelPot()).toBe(DUEL_CONFIG.STAKE * 2);
  });

  it('бой с ботом: победа возвращает ставку, проигрыш уходит в банк рулетки', () => {
    expect(botFightMoney(true)).toEqual({ refund: DUEL_CONFIG.STAKE, toBank: 0 });
    expect(botFightMoney(false)).toEqual({ refund: 0, toBank: DUEL_CONFIG.STAKE });
  });

  it('боёв с ботом осталось: сутки сбрасывают счётчик', () => {
    expect(botFightsLeft(0, '2026-01-01', '2026-01-01')).toBe(10);
    expect(botFightsLeft(4, '2026-01-01', '2026-01-01')).toBe(6);
    expect(botFightsLeft(10, '2026-01-01', '2026-01-01')).toBe(0);
    expect(botFightsLeft(99, '2026-01-01', '2026-01-01')).toBe(0);
    expect(botFightsLeft(10, '2025-12-31', '2026-01-01')).toBe(10);
  });

  it('бои одной пары идут в зачёт три раза в сутки', () => {
    expect(countsForStats(0)).toBe(true);
    expect(countsForStats(2)).toBe(true);
    expect(countsForStats(3)).toBe(false);
  });

  it('серия: победа продолжает, поражение обнуляет', () => {
    expect(nextBotStreak(0, true)).toBe(1);
    expect(nextBotStreak(4, true)).toBe(5);
    expect(nextBotStreak(7, false)).toBe(0);
  });
});

describe('дуэль: разбор команды', () => {
  it('ник с @ и без, любой регистр', () => {
    expect(parseDuelTarget(['@Fox'])).toEqual({ kind: 'viewer', login: 'fox' });
    expect(parseDuelTarget(['Fox'])).toEqual({ kind: 'viewer', login: 'fox' });
    expect(parseDuelTarget(['@@fox'])).toEqual({ kind: 'viewer', login: 'fox' });
  });

  it('bot и бот вызывают бота', () => {
    expect(parseDuelTarget(['bot'])).toEqual({ kind: 'bot' });
    expect(parseDuelTarget(['Бот'])).toEqual({ kind: 'bot' });
  });

  it('пустые аргументы - null', () => {
    expect(parseDuelTarget([])).toBeNull();
    expect(parseDuelTarget(['  '])).toBeNull();
    expect(parseDuelTarget(['@'])).toBeNull();
  });

  it('нельзя вызвать себя, чат-бота и пустой ник', () => {
    expect(isDuelableLogin('fox', 'Fox')).toBe(false);
    expect(isDuelableLogin('Nightbot', 'fox')).toBe(false);
    expect(isDuelableLogin('', 'fox')).toBe(false);
    expect(isDuelableLogin('anna', 'fox')).toBe(true);
  });
});

describe('дуэль: бой героев', () => {
  it('выбирает победителя и ходы сходятся с остатком здоровья', () => {
    const fight = simulateDuel({ heroId, level: 10 }, { heroId: otherId, level: 10 }, mid);
    expect(fight.turns.length).toBeGreaterThan(0);
    const last = fight.turns[fight.turns.length - 1]!;
    if (fight.decidedBy === 'knockout') {
      // Победитель стоит на ногах, проигравший на нуле
      const loserHp = fight.winner === 'challenger' ? last.enemyHp : last.heroHp;
      const winnerHp = fight.winner === 'challenger' ? last.heroHp : last.enemyHp;
      expect(loserHp).toBe(0);
      expect(winnerHp).toBeGreaterThan(0);
    }
  });

  it('при одном и том же rng бой повторяется', () => {
    const a = simulateDuel({ heroId, level: 12 }, { heroId: otherId, level: 9 }, seq([0.3, 0.7, 0.1]));
    const b = simulateDuel({ heroId, level: 12 }, { heroId: otherId, level: 9 }, seq([0.3, 0.7, 0.1]));
    expect(a).toEqual(b);
  });

  it('герой намного сильнее почти всегда выигрывает, с любой стороны', () => {
    const wins = { challenger: 0, opponent: 0 };
    for (let i = 0; i < 40; i++) {
      const rng = seq([(i % 10) / 10 + 0.01, 0.4, 0.8]);
      wins[simulateDuel({ heroId, level: 50 }, { heroId: otherId, level: 1 }, rng).winner] += 1;
      wins[simulateDuel({ heroId: otherId, level: 1 }, { heroId, level: 50 }, rng).winner] += 1;
    }
    // Сильный выиграл все 80 боёв: 40 раз как вызывающий и 40 как соперник
    expect(wins.challenger).toBe(40);
    expect(wins.opponent).toBe(40);
  });

  it('первый ход решает жребий: при равных героях выигрыши делятся примерно поровну', () => {
    let challengerWins = 0;
    const runs = 400;
    let seed = 7;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < runs; i++) {
      if (simulateDuel({ heroId, level: 20 }, { heroId, level: 20 }, rng).winner === 'challenger') challengerWins += 1;
    }
    expect(challengerWins / runs).toBeGreaterThan(0.4);
    expect(challengerWins / runs).toBeLessThan(0.6);
  });

  it('жребий за первый ход зеркалит ходы: у вызывающего всегда by="hero"', () => {
    const swapped = simulateDuel({ heroId, level: 5 }, { heroId: otherId, level: 5 }, seq([0.1, 0.5]));
    const straight = simulateDuel({ heroId, level: 5 }, { heroId: otherId, level: 5 }, seq([0.9, 0.5]));
    for (const fight of [swapped, straight]) {
      expect(fight.challengerMaxHp).toBe(Math.round(getHeroStats(heroId, 5).health));
      expect(fight.opponentMaxHp).toBe(Math.round(getHeroStats(otherId, 5).health));
      for (const turn of fight.turns) {
        expect(turn.heroHp).toBeLessThanOrEqual(fight.challengerMaxHp);
        expect(turn.enemyHp).toBeLessThanOrEqual(fight.opponentMaxHp);
      }
    }
  });
});

describe('дуэль: бот', () => {
  const lcg = (start: number) => {
    let seed = start;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  };
  // Сколько побед подряд набирает герой до первого поражения (потолок - 60, чтобы цикл кончался)
  const streakOf = (level: number, rng: () => number): number => {
    let streak = 0;
    while (streak < 60 && simulateBotDuel({ heroId, level }, streak, rng).winner === 'challenger') streak += 1;
    return streak;
  };
  const averageStreak = (level: number): number => {
    const rng = lcg(level * 7 + 3);
    let total = 0;
    for (let i = 0; i < 80; i++) total += streakOf(level, rng);
    return total / 80;
  };

  it('уровень бота зависит от серии: +2 за победу, не выше максимума героя', () => {
    const max = HEROES[0]!.maxLevel;
    expect(botLevel(heroId, 0)).toBe(1);
    expect(botLevel(heroId, 1)).toBe(1 + DUEL_CONFIG.BOT_LEVELS_PER_WIN);
    expect(botLevel(heroId, 5)).toBe(1 + 5 * DUEL_CONFIG.BOT_LEVELS_PER_WIN);
    expect(botLevel(heroId, 1000)).toBe(max);
    expect(botLevel(heroId, -4)).toBe(1);
  });

  it('первый бой серии равный: герой 1 уровня против бота 1 уровня', () => {
    const rng = lcg(11);
    let wins = 0;
    for (let i = 0; i < 200; i++) if (simulateBotDuel({ heroId, level: 1 }, 0, rng).winner === 'challenger') wins += 1;
    expect(wins).toBeGreaterThan(70);
    expect(wins).toBeLessThan(130);
  });

  it('сильный герой не проигрывает слабому боту в начале серии', () => {
    const rng = lcg(5);
    for (let i = 0; i < 50; i++) {
      expect(simulateBotDuel({ heroId, level: 50 }, 0, rng).winner).toBe('challenger');
    }
  });

  it('чем выше уровень героя, тем дальше серия', () => {
    const low = averageStreak(5);
    const mid = averageStreak(20);
    const high = averageStreak(40);
    expect(mid).toBeGreaterThan(low + 3);
    expect(high).toBeGreaterThan(mid + 3);
  });
});

describe('башня после выноса runBattle', () => {
  it('бой считается как раньше: победа в первый этаж у героя 50 уровня', () => {
    const neutral = { id: 'fury' as const, title: '-', description: '-', hero: {}, enemy: {} };
    const fight = simulateFight(heroId, 50, 1, neutral, mid);
    expect(fight.won).toBe(true);
    expect(fight.turns[fight.turns.length - 1]!.enemyHp).toBe(0);
  });
});

describe('дуэль: ходы кончились без нокаута', () => {
  // Оба бьют на 1 урона при огромном здоровье: за 200 ходов никто не падает
  const wall = { health: 100000, attack: 1, defense: 0, speed: 1 };

  it('побеждает тот, у кого осталась большая доля здоровья', () => {
    const tankier = { ...wall, health: 200000 };
    const fight = fightSides(tankier, wall, mid);
    expect(fight.decidedBy).toBe('hp');
    expect(fight.winner).toBe('challenger');
    expect(fightSides(wall, tankier, mid).winner).toBe('opponent');
  });

  it('при полном равенстве решает жребий', () => {
    // rng = 0.5 всегда: одинаковый урон с обеих сторон, здоровье равное, последний бросок 0.5 - не меньше 0.5
    const fight = fightSides(wall, wall, mid);
    expect(fight.decidedBy).toBe('coin');
    expect(fight.winner).toBe('opponent');
  });
});

describe('дуэль: титулы', () => {
  const earned = (category: string, level: number, rarity: number): EarnedAchievement => ({ category, level, rarity, value: 1 });

  it('на каждую ступень дуэльной категории есть титул', () => {
    for (const [id, titles] of Object.entries(DUEL_TITLES)) {
      const category = ACHIEVEMENT_CATEGORIES.find((item) => item.id === id);
      expect(category, id).toBeDefined();
      expect(titles.length, id).toBe(category!.thresholds.length);
    }
  });

  it('без дуэльных ачивок титула нет', () => {
    expect(duelTitleOf([])).toBeNull();
    expect(duelTitleOf([earned('jackpot', 3, 4)])).toBeNull();
  });

  it('берётся самый редкий, при равенстве - с большей ступенью', () => {
    expect(duelTitleOf([earned('duel-wins', 1, 1), earned('bot-wins', 2, 2)])).toBe(DUEL_TITLES['bot-wins']![1]);
    expect(duelTitleOf([earned('duel-wins', 2, 3), earned('bot-wins', 3, 3)])).toBe(DUEL_TITLES['bot-wins']![2]);
  });
});

describe('опыт героя за бой с ботом', () => {
  it('победа даёт больше поражения, оба малы, а день не даёт больше 30', () => {
    expect(botFightXp(true)).toBe(DUEL_CONFIG.BOT_XP_WIN);
    expect(botFightXp(false)).toBe(DUEL_CONFIG.BOT_XP_LOSS);
    expect(botFightXp(true)).toBeGreaterThan(botFightXp(false));
    expect(DUEL_CONFIG.BOT_XP_WIN * DUEL_CONFIG.BOT_FIGHTS_PER_DAY).toBe(30);
  });
});
