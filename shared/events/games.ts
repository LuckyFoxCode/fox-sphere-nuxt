import type { Lang } from '../i18n';
import type { PassiveProcKind } from '../passives';
import type { RaidBossModifierId } from '../raidBoss';
import type { RoulettePrizeType } from '../roulette';
import type { TowerTurn } from '../tower';

// Общий компактный индикатор ожидания ответа на вызов (!duel и !tower party):
// один однострочный чип Fox Glass на 60 с; null — активного ожидания нет.
export type PendingInvitePayload = {
  id: number;
  kind: 'duel' | 'tower-party';
  from: string;
  to: string;
  // Метка времени окончания ожидания (Date.now() + durationMs) и полная длительность в мс
  expiresAt: number;
  durationMs: number;
  // Команда принятия с префиксом (например, `!accept`)
  command: string;
  // Номер этажа босса для пати (не задан для дуэли)
  floor?: number;
} | null;

// Бой в башне: бот считает его целиком и присылает ходы, оверлей только проигрывает. `id` растёт
// на каждый бой (оверлей различает повтор того же зрителя). `queued` - ники тех, кто ждёт своей очереди.
export type TowerFightPayload = {
  id: number;
  // Без поля - бой башни. 'duel' - два зрителя, 'bot' - зритель против копии своего героя,
  // 'party' - кооп-пати 2v1 на босс-этаже Башни
  mode?: 'duel' | 'bot' | 'party';
  userId: string;
  displayName: string;
  heroId: string;
  // Ключ скина героя игрока (например, `valkyrie/lv15` или `valkyrie/lv50`); без него — базовый `heroId`
  heroSkin?: string;
  // Возвышение героя игрока (0 — нет, 1 — ★, 2 — ★★)
  heroAscension?: number;
  level: number;
  floor: number;
  won: boolean;
  // Первое покорение 100-го этажа этим зрителем — арена запускает праздничное конфетти
  firstConquer?: boolean;
  hero: { name: string; maxHp: number };
  // Помощник в режиме кооп-пати (2v1)
  helper?: {
    name: string;
    heroId: string;
    spriteId: string;
    level: number;
    ascension?: number;
    maxHp: number;
    tint: number | null;
    isBot?: boolean;
  };
  enemy: {
    kind: 'hero' | 'boss';
    spriteId: string;
    name: string;
    maxHp: number;
    // Оттенок вражеского героя (0xRRGGBB) или null
    tint: number | null;
    // Уровень и возвышение соперника в дуэли; у врагов башни не заданы
    level?: number;
    ascension?: number;
  };
  turns: TowerTurn[];
  // id бонуса дня (shared/towerBonus.ts), по которому считался бой
  bonus: string;
  queued: string[];
};

// Лотерея VIP (shared/lottery.ts). `lang` — язык бота, на нём подписи на оверлее (как у сундука).
// `lottery:draw` приходит в момент старта сцены: дальше всё идёт по таймингам из shared/lottery.ts.
// `entries` — выборка имён участников для ленты (не больше LOTTERY_ENTRIES_MAX), `total` — сколько их
// на самом деле. `winners` — по местам, 1..5; `returning` — у зрителя был VIP с прошлой недели (продлевается).
export type LotteryWinnerPayload = {
  userId: string;
  username: string;
  returning: boolean;
};

export type LotteryDrawPayload = {
  id: string;
  total: number;
  entries: string[];
  winners: LotteryWinnerPayload[];
  lang: Lang;
};

// Список держателей билетов по `!tickets` (от 10): `names` — первые из них, `total` — все
export type LotteryParticipantsPayload = {
  total: number;
  names: string[];
  lang: Lang;
};

// Зритель набрал недельный XP и получил билет
export type LotteryTicketPayload = {
  userId: string;
  username: string;
  lang: Lang;
};

// Рулетка. Поля те же, что у `roulette:spin-result` в старом fox-sphere. Приходит в момент старта
// ленты; через ROULETTE_SPIN_ANIMATION_MS лента встаёт на этом призе. `coinAmount` у джекпота — весь
// забранный банк, `jackpotTotalAfter` — банк после спина.
export type RouletteSpinResultPayload = {
  userId: string;
  username: string;
  prizeType: RoulettePrizeType;
  coinAmount: number;
  xpAmount: number;
  jackpotWon: boolean;
  jackpotTotalAfter: number;
};

// Банк рулетки. После спина приходит в момент остановки ленты, чтобы шапка не выдала результат раньше.
export type JackpotPayload = {
  jackpotTotal: number;
};

// Рейд-босс (shared/raidBoss.ts). Бот считает весь бой и шлёт его по ходу: `start` - босс вышел и ждёт
// команду, `join` - герой встал в ряд, `fight` - окно закрылось (HP зафиксировано), `hits` - удары за
// секунду, `end` - итог. `id` общий у всех событий одного босса. Удары героев сверх SHOWN_HEROES приходят
// одним числом в `crowd`. Участники рисуются по `userId` из `join`.
export type RaidBossSource = {
  kind: 'raid' | 'admin' | 'points' | 'timer';
  // Ник рейдера или того, кто вызвал за баллы; иначе null
  by: string | null;
};

export type RaidBossStartPayload = {
  id: number;
  boss: { id: string; name: string };
  source: RaidBossSource;
  joinMs: number;
  fightMs: number;
  lang: Lang;
  // Ручной модификатор боя (если не 'none')
  modifier?: RaidBossModifierId;
};

export type RaidBossJoinPayload = {
  id: number;
  userId: string;
  displayName: string;
  heroId: string;
  skin?: string;
  // Сколько героев в бою с этим
  count: number;
};

export type RaidBossFightPayload = {
  id: number;
  maxHp: number;
  fightMs: number;
  count: number;
  modifier?: RaidBossModifierId;
  smallSquad?: boolean;
  tankAura?: number;
};

export type RaidBossHitsPayload = {
  id: number;
  // Начало отрезка, мс от начала боя; `at` - мс удара от начала отрезка
  atMs: number;
  hits: { userId: string; damage: number; crit: boolean; at: number; proc?: PassiveProcKind }[];
  // Остальные герои, не вошедшие в SHOWN_HEROES: удары и урон одной суммой
  crowd: { hits: number; damage: number } | null;
  // HP босса после последнего удара пачки
  bossHp: number;
};

export type RaidBossEndPayload = {
  id: number;
  // 'cancelled' - вступило меньше двух, бой не начинался
  outcome: 'won' | 'lost' | 'cancelled';
  bossHp: number;
  maxHp: number;
  // Банк монет, поделённый между участниками
  pot: number;
  count: number;
  lastHit: { userId: string; displayName: string } | null;
  // Первые три по урону
  top: { userId: string; displayName: string; damage: number; hits: number }[];
};

// Отсчёт до босса «раз за стрим» в шапке сцены. null - отсчёта нет (тумблер выключен, эфира нет или босс уже был)
export type RaidBossCountdownPayload = { fireAt: number } | null;

// Снимок активного рейд-босса при подключении/перезагрузке оверлея. null - активного боя нет
export type RaidBossSyncPayload = {
  id: number;
  boss: { id: string; name: string };
  source: RaidBossSource;
  phase: 'joining' | 'fighting';
  joinMs: number;
  fightMs: number;
  // Сколько мс прошло с начала текущей фазы (joining или fighting)
  elapsedMs: number;
  // Первые SHOWN_HEROES героев (остальные рисуются счётчиком)
  fighters: { userId: string; displayName: string; heroId: string; skin?: string }[];
  count: number;
  maxHp: number;
  bossHp: number;
  lang: Lang;
  modifier?: RaidBossModifierId;
  smallSquad?: boolean;
  tankAura?: number;
} | null;
