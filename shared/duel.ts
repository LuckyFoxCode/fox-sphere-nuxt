// Дуэли: бой героя с героем другого зрителя и бой с ботом. Чистые функции без базы и сети: бот
// считает по ним результат и деньги, оверлей проигрывает те же ходы. Формулы боя общие с башней
// (`runBattle` в tower.ts), здесь только правила дуэли: ставка, соперник, ничья, усиление бота.
import { getHeroStats, HEROES, type HeroStats } from './heroes';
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
  // Победы над одним и тем же соперником засчитываются в ачивки и серию не больше раз в сутки
  SAME_OPPONENT_DAILY: 3,
  // Бот сильнее на этот шаг (доля от статов героя) за каждую победу подряд
  BOT_STREAK_BONUS: 0.08,
  // Выше серия на силу бота не влияет, иначе после долгой серии он станет непобедимым
  BOT_STREAK_CAP: 25,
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

export type Duelist = { heroId: string; level: number };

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

const toSide = (stats: HeroStats): BattleSide => ({
  health: Math.round(stats.health),
  attack: stats.attack,
  defense: stats.defense,
  speed: stats.speed,
});

const flipTurn = (turn: TowerTurn): TowerTurn => ({
  by: turn.by === 'hero' ? 'enemy' : 'hero',
  damage: turn.damage,
  heroHp: turn.enemyHp,
  enemyHp: turn.heroHp,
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

// Дуэль двух зрителей: статы героев с их уровнями, без бонусов дня и без оттенков
export const simulateDuel = (
  challenger: Duelist,
  opponent: Duelist,
  rng: () => number = Math.random,
): DuelFight =>
  fightSides(
    toSide(getHeroStats(challenger.heroId, challenger.level)),
    toSide(getHeroStats(opponent.heroId, opponent.level)),
    rng,
  );

// Бот зеркалит героя зрителя: тот же уровень, а сила растёт с каждой победой подряд
export const botStrength = (streak: number): number =>
  1 + DUEL_CONFIG.BOT_STREAK_BONUS * Math.min(Math.max(0, Math.floor(streak)), DUEL_CONFIG.BOT_STREAK_CAP);

export const botStats = (heroId: string, level: number, streak: number): HeroStats => {
  const base = getHeroStats(heroId, level);
  const strength = botStrength(streak);
  return {
    health: Math.round(base.health * strength),
    attack: Math.round(base.attack * strength * 100) / 100,
    defense: Math.round(base.defense * strength * 100) / 100,
    speed: base.speed,
  };
};

// Какого героя выставляет бот: случайный из каталога, но не копия героя зрителя
export const pickBotHero = (playerHeroId: string, rng: () => number = Math.random): string => {
  const pool = HEROES.filter((hero) => hero.id !== playerHeroId);
  const hero = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  if (!hero) throw new Error('В каталоге нет героев для бота');
  return hero.id;
};

// Бой зрителя с ботом: `challenger` - зритель, `opponent` - бот
export const simulateBotDuel = (
  player: Duelist,
  botHeroId: string,
  streak: number,
  rng: () => number = Math.random,
): DuelFight =>
  fightSides(
    toSide(getHeroStats(player.heroId, player.level)),
    toSide(botStats(botHeroId, player.level, streak)),
    rng,
  );

// Серия побед над ботом: победа продолжает, поражение обнуляет
export const nextBotStreak = (streak: number, won: boolean): number => (won ? streak + 1 : 0);

// Деньги боя с ботом: ставка списывается при старте. Победа возвращает её, проигрыш уходит в банк рулетки
export const botFightMoney = (won: boolean): { refund: number; toBank: number } =>
  won ? { refund: DUEL_CONFIG.STAKE, toBank: 0 } : { refund: 0, toBank: DUEL_CONFIG.STAKE };

export const botFightsLeft = (used: number, usedDay: string, today: string = dayKey()): number =>
  Math.max(0, DUEL_CONFIG.BOT_FIGHTS_PER_DAY - (usedDay === today ? used : 0));

// Идёт ли победа над этим соперником в ачивки и серию. `winsToday` - сколько побед над ним
// уже засчитано сегодня. Монеты и сам бой от этого не зависят: страдает только накрутка статистики
export const countsForStats = (winsToday: number): boolean => winsToday < DUEL_CONFIG.SAME_OPPONENT_DAILY;
