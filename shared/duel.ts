// Дуэли: бой героя с героем другого зрителя и бой с ботом. Чистые функции без базы и сети: бот
// считает по ним результат и деньги, оверлей проигрывает те же ходы. Формулы боя общие с башней
// (`runBattle` в tower.ts), здесь только правила дуэли: ставка, соперник, ничья, лестница бота.
import { getHeroById, getHeroStats } from './heroes';
import type { EarnedAchievement } from './achievements';
import { getPassiveTier } from './passives';
import { runBattle, dayKey, type BattleSide, type TowerTurn } from './tower';

export const DUEL_CONFIG = {
  // Ставка с каждого участника, и в дуэли с игроком, и в бою с ботом
  STAKE: 50,
  // Сколько вызов ждёт ответа
  CHALLENGE_TTL_MS: 60_000,
  // Пауза между вызовами одного зрителя, чтобы чат не заспамили
  CHALLENGE_COOLDOWN_MS: 15_000,
  // Боёв с ботом в сутки на зрителя
  BOT_FIGHTS_PER_DAY: 10,
  // Бои между одной и той же парой зрителей засчитываются в ачивки не больше раз в сутки
  SAME_OPPONENT_DAILY: 3,
  // Лестница бота: на сколько уровней он выше за каждую победу подряд (серия 0 - бот 1 уровня)
  BOT_LEVELS_PER_WIN: 2,
  // Опыт героя за бой с ботом: мало, чтобы не конкурировать с башней. Потолок в сутки не нужен отдельно:
  // 10 боёв по 3 опыта - это 30 в день
  BOT_XP_WIN: 3,
  BOT_XP_LOSS: 1,
} as const;

// Банк дуэли: ставки обоих. Победитель забирает всё, комиссии нет
export const duelPot = (): number => DUEL_CONFIG.STAKE * 2;

// Чат-боты и сервисные аккаунты: вызвать их на дуэль нельзя
export const NON_DUELIST_LOGINS: readonly string[] = [
  'nightbot',
  'streamelements',
  'streamlabs',
  'moobot',
  'fossabot',
  'wizebot',
  'sery_bot',
];

export const isDuelableLogin = (login: string, selfLogin: string): boolean => {
  const name = login.trim().toLowerCase();
  return name !== '' && name !== selfLogin.trim().toLowerCase() && !NON_DUELIST_LOGINS.includes(name);
};

export type DuelTarget = { kind: 'bot' } | { kind: 'viewer'; login: string };

// «!duel @ник», «!duel ник», «!duel bot|бот»: что вызывает зритель. Пустые аргументы - null
export const parseDuelTarget = (args: readonly string[]): DuelTarget | null => {
  const first = (args[0] ?? '').trim().replace(/^@+/, '').toLowerCase();
  if (first === '') return null;
  if (first === 'bot' || first === 'бот') return { kind: 'bot' };
  return { kind: 'viewer', login: first };
};

export type Duelist = { heroId: string; level: number; ascension?: number };

export type DuelFight = {
  // Исход глазами вызывающего (для боя с ботом - самого зрителя)
  winner: 'challenger' | 'opponent';
  // Чем решился: нокаутом, остатком здоровья по истечении ходов или жребием при полном равенстве
  decidedBy: 'knockout' | 'hp' | 'coin';
  challengerMaxHp: number;
  opponentMaxHp: number;
  // `by: 'hero'` - ходит вызывающий, `by: 'enemy'` - соперник; формат тот же, что у башни
  turns: TowerTurn[];
};

const toSide = (heroId: string, level: number, ascension = 0): BattleSide => {
  const hero = getHeroById(heroId);
  const stats = getHeroStats(heroId, level, ascension);
  return {
    health: Math.round(stats.health),
    attack: stats.attack,
    defense: stats.defense,
    speed: stats.speed,
    passive: { role: hero.role, tier: getPassiveTier(hero, level, ascension) },
  };
};

const flipTurn = (turn: TowerTurn): TowerTurn => ({
  by: turn.by === 'hero' ? 'enemy' : 'hero',
  damage: turn.damage,
  heroHp: turn.enemyHp,
  enemyHp: turn.heroHp,
  ...(turn.proc ? { proc: turn.proc } : {}),
});

// Общий бой двух сторон. Первый удар при равной скорости достаётся жребием, а не вызывающему:
// иначе у того, кто бросил вызов, было бы постоянное небольшое преимущество
export const fightSides = (challenger: BattleSide, opponent: BattleSide, rng: () => number): DuelFight => {
  const swapped = rng() < 0.5;
  const battle = swapped ? runBattle(opponent, challenger, rng) : runBattle(challenger, opponent, rng);
  const turns = swapped ? battle.turns.map(flipTurn) : battle.turns;
  const challengerMaxHp = swapped ? battle.enemyMaxHp : battle.heroMaxHp;
  const opponentMaxHp = swapped ? battle.heroMaxHp : battle.enemyMaxHp;

  if (!battle.timedOut) {
    const firstWon = battle.won;
    const challengerWon = swapped ? !firstWon : firstWon;
    return {
      winner: challengerWon ? 'challenger' : 'opponent',
      decidedBy: 'knockout',
      challengerMaxHp,
      opponentMaxHp,
      turns,
    };
  }

  // Ходы кончились, а никто не упал: побеждает тот, у кого осталась большая доля здоровья
  const last = turns[turns.length - 1];
  const challengerShare = (last?.heroHp ?? challengerMaxHp) / challengerMaxHp;
  const opponentShare = (last?.enemyHp ?? opponentMaxHp) / opponentMaxHp;
  if (challengerShare !== opponentShare) {
    return {
      winner: challengerShare > opponentShare ? 'challenger' : 'opponent',
      decidedBy: 'hp',
      challengerMaxHp,
      opponentMaxHp,
      turns,
    };
  }
  return {
    winner: rng() < 0.5 ? 'challenger' : 'opponent',
    decidedBy: 'coin',
    challengerMaxHp,
    opponentMaxHp,
    turns,
  };
};

// Дуэль двух зрителей: статы героев с их уровнями и классовыми пассивками, без бонусов дня и оттенков
export const simulateDuel = (
  challenger: Duelist,
  opponent: Duelist,
  rng: () => number = Math.random,
): DuelFight =>
  fightSides(
    toSide(challenger.heroId, challenger.level, challenger.ascension ?? 0),
    toSide(opponent.heroId, opponent.level, opponent.ascension ?? 0),
    rng,
  );

// Бот поднимается по лестнице: он тот же герой, что у зрителя, но его уровень зависит только от серии
// (1, 3, 5, ... и не выше максимума героя). Зеркало уровня зрителя не годилось: прокачка поднимала бы и бота,
// и серия не зависела бы от героя. Здесь же чем выше уровень героя, тем дальше серия (проверено симуляцией)
export const botLevel = (heroId: string, streak: number): number =>
  Math.min(getHeroById(heroId).maxLevel, 1 + DUEL_CONFIG.BOT_LEVELS_PER_WIN * Math.max(0, Math.floor(streak)));

// Бой зрителя с ботом: `challenger` - зритель, `opponent` - бот в облике того же героя
export const simulateBotDuel = (
  player: Duelist,
  streak: number,
  rng: () => number = Math.random,
): DuelFight =>
  fightSides(
    toSide(player.heroId, player.level, player.ascension ?? 0),
    toSide(player.heroId, botLevel(player.heroId, streak)),
    rng,
  );

// Серия побед над ботом: победа продолжает, поражение обнуляет
export const nextBotStreak = (streak: number, won: boolean): number => (won ? streak + 1 : 0);

// Деньги боя с ботом: ставка списывается при старте. Победа возвращает её, проигрыш уходит в банк рулетки
export const botFightMoney = (won: boolean): { refund: number; toBank: number } =>
  won ? { refund: DUEL_CONFIG.STAKE, toBank: 0 } : { refund: 0, toBank: DUEL_CONFIG.STAKE };

// Опыт героя за бой с ботом
export const botFightXp = (won: boolean): number => (won ? DUEL_CONFIG.BOT_XP_WIN : DUEL_CONFIG.BOT_XP_LOSS);

export const botFightsLeft = (used: number, usedDay: string, today: string = dayKey()): number =>
  Math.max(0, DUEL_CONFIG.BOT_FIGHTS_PER_DAY - (usedDay === today ? used : 0));

// Идёт ли дуэль в ачивки и серию. `pairFightsToday` - сколько боев между этими двумя зрителями уже
// засчитано сегодня (в любую сторону: иначе друзья по очереди сдают друг другу победы). Монеты и сам бой
// от этого не зависят: страдает только накрутка статистики
export const countsForStats = (pairFightsToday: number): boolean => pairFightsToday < DUEL_CONFIG.SAME_OPPONENT_DAILY;

// Титулы за дуэльные ачивки: по одному на ступень категории. Ничего не хранится и не выдаётся руками,
// титул считается из счётчиков, как и сами ачивки
export const DUEL_TITLES: Readonly<Record<string, readonly string[]>> = {
  'duel-wins': ['Arena Rookie', 'Fighter', 'Duelist', 'Duel Master', 'Arena Champion'],
  'bot-wins': ['Tester', 'Bot Hunter', 'Tamer', 'Bot Terror', 'Machine Lord'],
  'bot-streak': ['On a Roll', 'Streaker', 'Unstoppable', 'Berserker', 'Streak Legend'],
  'duel-stronger': ['Daredevil', 'Bold One', 'Challenge Accepted', 'Giant Crusher', 'Titan Slayer'],
};

// Самый редкий из заработанных титулов; при равной редкости берётся тот, что выше ступенью. Нет ачивок - null
export const duelTitleOf = (earned: readonly EarnedAchievement[]): string | null => {
  let best: { rarity: number; level: number; title: string } | null = null;
  for (const item of earned) {
    const title = DUEL_TITLES[item.category]?.[item.level - 1];
    if (!title) continue;
    if (!best || item.rarity > best.rarity || (item.rarity === best.rarity && item.level > best.level)) {
      best = { rarity: item.rarity, level: item.level, title };
    }
  }
  return best?.title ?? null;
};
