// Все фразы, которые бот пишет в чат, и надписи алерта сундука. Новая фраза сначала появляется
// здесь, и TypeScript не даст забыть её ни в одном языке.

type NameMessage = (name: string) => string;
type CoinsMessage = (name: string, coins: number) => string;
// Столько вариантов у «сорвалась» и у улова монет, во всех языках поровну
type Three<T> = [T, T, T];
type Five<T> = [T, T, T, T, T];

export type ProfileStats = {
  lvl: number;
  // XP внутри текущего уровня и сколько его нужно до следующего
  xp: number;
  xpToNext: number;
  coins: number;
  rank: number;
};

export type FishMessages = {
  cast: NameMessage;
  already: NameMessage;
  cooldown: (name: string, secondsLeft: number) => string;
  empty: Three<NameMessage>;
  coins: Three<CoinsMessage>;
  xp: (name: string, xp: number) => string;
  // Сундук не платит игроку: текст не должен читаться как личная выплата
  bank: (name: string, coins: number) => string;
};

export type TowerMessages = {
  queued: (name: string, position: number) => string;
  alreadyQueued: NameMessage;
  noAttempts: (name: string, max: number) => string;
  complete: NameMessage;
  won: (
    name: string,
    hero: string,
    floor: number,
    enemy: string,
    coins: number,
    xp: number,
    levelUp: number | null,
    left: number,
    accountXp?: number,
  ) => string;
  lost: (
    name: string,
    hero: string,
    floor: number,
    enemy: string,
    xp: number,
    levelUp: number | null,
    left: number,
    accountXp?: number,
  ) => string;
  conquered: (name: string, hero: string, coins: number, accountXp: number) => string;
  // Кооп-пати на боссов (!tower party @ник / !tower party bot)
  partyUsage: (name: string, prefix: string) => string;
  partyNotBossFloor: (name: string, floor: number) => string;
  partyNeedSoloFail: (name: string, floor: number, prefix: string) => string;
  partyNoLimit: (name: string, max: number) => string;
  partyNotFound: (name: string, target: string) => string;
  partyCannotInvite: (name: string, target: string) => string;
  partyBusy: NameMessage;
  partyHelperBusy: (name: string, helper: string) => string;
  partyBotNotEnough: (name: string, cost: number, have: number) => string;
  partyInvited: (
    host: string,
    hero: string,
    floor: number,
    boss: string,
    helper: string,
    seconds: number,
    prefix: string,
  ) => string;
  partyExpired: (host: string, helper: string) => string;
  partyDeclined: (host: string, helper: string) => string;
  partyAcceptFailed: (helper: string, host: string) => string;
  partyWon: (
    host: string,
    hero: string,
    helper: string,
    helperHero: string,
    floor: number,
    boss: string,
    coins: number,
    xp: number,
    levelUp: number | null,
    left: number,
    helperCoins: number,
    accountXp?: number,
  ) => string;
  partyLost: (
    host: string,
    hero: string,
    helper: string,
    helperHero: string,
    floor: number,
    boss: string,
    xp: number,
    levelUp: number | null,
    left: number,
    accountXp?: number,
  ) => string;
};

export type RaidBossMessages = {
  // Босс вышел: `by` - ник рейдера или того, кто вызвал за баллы (иначе null), `modifier` - подпись активного модификатора
  appeared: (
    kind: 'raid' | 'admin' | 'points' | 'timer',
    by: string | null,
    boss: string,
    seconds: number,
    prefix: string,
    modifier?: string | null,
  ) => string;
  cancelled: (boss: string) => string;
  won: (boss: string, count: number, pot: number, lastHit: string | null, top: string | null, topDamage: number) => string;
  lost: (boss: string, count: number, coinsEach: number) => string;
  busy: NameMessage;
};

export type DuelMessages = {
  usage: (name: string, prefix: string) => string;
  notFound: (name: string, target: string) => string;
  // Вызвать нельзя: сам себя, чат-бота
  cannotChallenge: (name: string, target: string) => string;
  notEnough: (name: string, stake: number, have: number) => string;
  opponentBroke: (name: string, opponent: string, stake: number) => string;
  // У самого зрителя уже есть открытый вызов или его вызвали
  busy: NameMessage;
  opponentBusy: (name: string, opponent: string) => string;
  challenge: (name: string, hero: string, level: number, opponent: string, stake: number, seconds: number, prefix: string) => string;
  expired: (name: string, opponent: string) => string;
  nothingToAccept: NameMessage;
  declined: (challenger: string, opponent: string) => string;
  // Монет не хватило уже при принятии: кто именно и сколько нужно
  acceptFailed: (name: string, who: string, stake: number) => string;
  fought: (winner: string, winnerHero: string, winnerLevel: number, loser: string, loserHero: string, loserLevel: number, pot: number) => string;
  botNoFights: (name: string, max: number) => string;
  botWon: (name: string, hero: string, botHero: string, streak: number, left: number, xp: number, levelUp: number | null) => string;
  botLost: (name: string, hero: string, botHero: string, stake: number, left: number, xp: number, levelUp: number | null) => string;
};

export type HeroMessages = {
  buyUsage: (name: string, prefix: string) => string;
  useUsage: (name: string, prefix: string) => string;
  // Список названий через запятую
  unknown: (name: string, heroes: string) => string;
  alreadyOwned: (name: string, hero: string) => string;
  notEnough: (name: string, hero: string, price: number, have: number, shortfall: number) => string;
  bought: (name: string, hero: string, price: number, coinsAfter: number, prefix: string) => string;
  notOwned: (name: string, hero: string, prefix: string) => string;
  // Фрукт роста: +1 уровень активному герою
  fruitBought: (name: string, hero: string, level: number, price: number, coinsAfter: number) => string;
  fruitNotEnough: (name: string, hero: string, price: number, have: number, shortfall: number) => string;
  fruitMaxLevel: (name: string, hero: string) => string;
  alreadyActive: (name: string, hero: string) => string;
  equipped: (name: string, hero: string) => string;
  // Герой доступен только по подписке или роли (не продаётся за монеты)
  roleOnly: (name: string, hero: string, access: 'sub' | 'mod' | 'supermod', prefix: string) => string;
  accessDenied: (name: string, hero: string, access: 'sub' | 'mod' | 'supermod') => string;
  // Выбор скина эволюции (!use skin <1|15|50|auto>)
  skinUsage: (name: string, prefix: string, tiers: string) => string;
  skinNoEvolutions: (name: string, hero: string) => string;
  skinLocked: (name: string, hero: string, needLevel: number, currentLevel: number) => string;
  skinChanged: (name: string, hero: string, tier: number | null) => string;
  // Возвышение базового героя на Lv 50 (!ascend): ★ за 1500, ★★ за 2000
  ascendNotEligible: (name: string, hero: string) => string;
  ascendNeedLevel: (name: string, hero: string, needLevel: number, currentLevel: number) => string;
  ascendMax: (name: string, hero: string) => string;
  ascendNotEnough: (name: string, hero: string, stars: string, price: number, have: number, shortfall: number) => string;
  ascendDone: (name: string, hero: string, stars: string, passiveTier: string, price: number, coinsAfter: number) => string;
  // Витрина в чат: каждый герой с ценой (0 — бесплатный)
  shop: (name: string, items: { name: string; price: number }[], prefix: string) => string;
};

export type PivoMessages = {
  regular: Five<NameMessage>;
  golden: NameMessage;
};

// Команды выдачи и снятия VIP (!addvip, !removevip). `mod` — кто выдал, `name` — кому
export type VipMessages = {
  added: (mod: string, name: string) => string;
  removed: (mod: string, name: string) => string;
  // Подсказка при команде без ника: `prefix` — префикс команд, `command` — addvip или removevip
  usage: (name: string, prefix: string, command: string) => string;
  notFound: (name: string) => string;
  denied: (name: string) => string;
  // Twitch отказал или у бота нет токена стримера: подробности только в логе бота
  failed: (name: string) => string;
};

// Команды !addfounder и !removefounder: те же поля, что у VIP; `mod` — кто выдал, `name` — кому
export type FounderMessages = VipMessages;

// Буст XP (!xpboost). `minutes` — на сколько включён, `multiplier` — во сколько раз больше XP
export type XpBoostMessages = {
  started: (name: string, minutes: number, multiplier: number) => string;
  // Подсказка при неверной длительности: допустимый диапазон в минутах
  usage: (name: string, prefix: string, min: number, max: number) => string;
  cancelled: NameMessage;
  noActive: NameMessage;
};

// Таймер на оверлее (!timer, !stoptimer). `title` печатается как набрал стример
export type TimerMessages = {
  started: (name: string, minutes: number, title: string) => string;
  usage: (name: string, prefix: string) => string;
  stopped: NameMessage;
};

// Задачи эфира Focus / Task Checklist (!task, !settask, !done)
export type TaskMessages = {
  current: (name: string, title: string, done: number, total: number) => string;
  allDone: (name: string, done: number, total: number) => string;
  empty: (name: string, prefix: string) => string;
  added: (name: string, title: string, count: number, max: number) => string;
  full: (name: string, max: number, prefix: string) => string;
  cleared: NameMessage;
  completed: (name: string, title: string, done: number, total: number) => string;
  alreadyAllDone: NameMessage;
  notFound: (name: string, index: number, total: number) => string;
  usage: (name: string, prefix: string) => string;
};

// Счётчик эфира (!count, !count+, !count-)
export type CounterMessages = {
  show: (name: string, label: string, value: number) => string;
  empty: (name: string, prefix: string) => string;
  updated: (name: string, label: string, value: number) => string;
  reset: (name: string, label: string) => string;
  cleared: NameMessage;
  usage: (name: string, prefix: string) => string;
};

// Надписи алерта «сундук» на оверлее; ник на нём печатается отдельной строкой
export type ChestAlertMessages = {
  label: string;
  toBank: (coins: number) => string;
};

// Лотерея VIP: чат (`!ticket`, `!tickets`, `!runlottery`) и надписи сцены на оверлее
export type LotteryMessages = {
  ticketEarned: NameMessage;
  ticketHave: NameMessage;
  ticketProgress: (name: string, xp: number, threshold: number) => string;
  alreadyRunning: NameMessage;
  // Анонс в начале розыгрыша и в конце: уходят анонсами Twitch
  start: string;
  final: string;
  vipFailed: NameMessage;
  postponed: string;
  noTicketsYet: string;
  totalTickets: (count: number) => string;
  ticketList: (names: string, count: number, threshold: number) => string;
};

// Надписи сцены лотереи и алерта билета на оверлее; ники печатаются как есть
export type LotterySceneMessages = {
  label: string;
  title: string;
  intro: string;
  drawing: string;
  finale: string;
  entries: string;
  newVip: string;
  extended: string;
  until: string;
  listLabel: string;
  listTitle: (count: number) => string;
  more: (count: number) => string;
  ticketLabel: string;
  ticketDetail: string;
};

export type SpinMessages = {
  cooldown: (name: string, secondsLeft: number, prefix: string) => string;
  notEnough: (name: string, price: number, have: number) => string;
  coins: CoinsMessage;
  xp: (name: string, xp: number) => string;
  jackpotAnnounce: NameMessage;
  jackpotResult: (name: string, coins: number, bank: number) => string;
  statsNone: (name: string, prefix: string) => string;
  stats: (name: string, spins: number, win: number, loss: number) => string;
};

export type BotMessages = {
  levelUp: (name: string, lvl: number) => string;
  streamLevelUp: (lvl: number) => string;
  follow: NameMessage;
  raid: (name: string, viewers: number) => string;
  coins: CoinsMessage;
  site: (name: string, url: string) => string;
  profile: (name: string, stats: ProfileStats) => string;
  spin: SpinMessages;
  fish: FishMessages;
  hero: HeroMessages;
  tower: TowerMessages;
  duel: DuelMessages;
  raidBoss: RaidBossMessages;
  pivo: PivoMessages;
  vip: VipMessages;
  founder: FounderMessages;
  // Ответ в чат на награду за баллы: `name` — кто активировал, `title` — название награды
  reward: (name: string, title: string) => string;
  // Обмен баллов на монеты: `title` — название награды, `coins` — сколько монет зачислено
  exchange: (name: string, title: string, coins: number) => string;
  // Награда «Flex Leaderboard»: `top` — готовая строка топ-5, `yourRank` — место активировавшего, если он вне топа
  leaderboard: (name: string, top: string, yourRank: string | null) => string;
  // Отказ командам для стримера и модераторов (!xpboost, !timer, !stoptimer)
  denied: NameMessage;
  xpBoost: XpBoostMessages;
  timer: TimerMessages;
  task: TaskMessages;
  counter: CounterMessages;
  chestAlert: ChestAlertMessages;
  lottery: LotteryMessages;
  lotteryScene: LotterySceneMessages;
};
