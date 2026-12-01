// Что раздел админки «Зрители» получает от сервера.
import type { AchievementCounters } from './achievements';

export type AdminViewer = {
  id: number;
  username: string;
  lvl: number;
  xp: number;
  coins: number;
  createdAt: string;
  // Когда сообщение в чате в последний раз дало XP; null — ни разу
  lastXpAt: string | null;
  // Из Twitch через бота; null — узнать не удалось
  isFollower: boolean | null;
  followedAt: string | null;
  isStreamer: boolean;
  isBot: boolean;
  // Модератор и саб — по бейджам последнего сообщения
  isMod: boolean;
  isSubscriber: boolean;
  isFounder: boolean;
  isPermanentVip: boolean;
  // Временный VIP из последней лотереи
  isLuckyVip: boolean;
  hasTicket: boolean;
};

export type AdminCoinRecord = { id: number; amount: number; reason: string; createdAt: string };

// followersProblem — почему статус фолловера неизвестен; пусто — всё хорошо
export type AdminViewers = { viewers: AdminViewer[]; followersProblem: string };

export type AdminViewerDetails = {
  viewer: AdminViewer;
  followersProblem: string;
  spinsCount: number;
  totalWin: number;
  totalLoss: number;
  goldenBeers: number;
  xpThisWeek: number;
  // Из них считаются ачивки, как в боте; там же лучший стрик
  counters: AchievementCounters;
  // Награждённые стрики просмотров, новые сверху
  streaks: { value: number; createdAt: string }[];
  // towerFloor — этажей башни, пройденных именно этим героем; since — когда куплен
  heroes: { id: string; name: string; level: number; active: boolean; towerFloor: number; since: string }[];
  // Все операции с монетами, новые сверху
  history: AdminCoinRecord[];
};

// Причины из CoinHistory (prisma/schema.prisma)
export const COIN_REASONS: Record<string, string> = {
  BOSS_REWARD: 'Награда за босса',
  TOWER_REWARD: 'Награда за башню',
  GIFT: 'Подарок',
  LOTTERY: 'Лотерея',
  CHANGE_POINTS: 'Обмен баллов канала',
  WATCH_STREAK: 'Стрик просмотров',
  SPIN: 'Спин рулетки',
  SPIN_PRIZE: 'Приз рулетки',
  JACKPOT: 'Джекпот',
  FISH: 'Рыбалка',
  HERO_PURCHASE: 'Покупка героя',
  FRUIT_PURCHASE: 'Фрукт роста',
};

// Сколько монет пришло и ушло по истории операций (положительные и отрицательные суммы раздельно).
// Это итог по записям истории, а не баланс: изменения монет без строки в истории сюда не попадают.
export const coinTotals = (history: readonly Pick<AdminCoinRecord, 'amount'>[]) => {
  let earned = 0;
  let spent = 0;
  for (const { amount } of history) {
    if (amount > 0) earned += amount;
    else spent -= amount;
  }
  return { earned, spent };
};

// Группы причин для фильтра истории. Незнакомая причина попадает в «Прочее»: список растёт вместе с ботом.
export const COIN_REASON_GROUPS = [
  { id: 'roulette', label: 'Рулетка', reasons: ['SPIN', 'SPIN_PRIZE', 'JACKPOT'] },
  { id: 'rewards', label: 'Награды', reasons: ['BOSS_REWARD', 'TOWER_REWARD', 'WATCH_STREAK', 'FISH', 'LOTTERY'] },
  { id: 'purchases', label: 'Покупки', reasons: ['HERO_PURCHASE', 'FRUIT_PURCHASE'] },
  { id: 'other', label: 'Прочее', reasons: [] },
] as const;

export type CoinReasonGroupId = (typeof COIN_REASON_GROUPS)[number]['id'];

export const coinReasonGroup = (reason: string): CoinReasonGroupId =>
  COIN_REASON_GROUPS.find((group) => (group.reasons as readonly string[]).includes(reason))?.id ?? 'other';

export type AdminCoinRecordWithBalance = AdminCoinRecord & { balanceAfter: number };

// Баланс после каждой операции. История идёт от новых к старым, поэтому баланс после самой новой равен текущему,
// а дальше откатываем суммы назад. Если какое-то изменение монет не записалось в историю, баланс в прошлом
// отличается от настоящего: график показывает «по истории», а не «как было».
export const withBalances = (history: readonly AdminCoinRecord[], currentCoins: number): AdminCoinRecordWithBalance[] => {
  let running = currentCoins;
  return history.map((record) => {
    const balanceAfter = running;
    running -= record.amount;
    return { ...record, balanceAfter };
  });
};

// Периоды графика: число дней или null — всё время
export const COIN_PERIODS = [
  { id: '7', label: '7 дней', days: 7 },
  { id: '30', label: '30 дней', days: 30 },
  { id: 'all', label: 'Всё время', days: null },
] as const;

export type CoinPeriodId = (typeof COIN_PERIODS)[number]['id'];

const DAY_MS = 86_400_000;

// Начало периода в мс; null — всё время. Операции с createdAt не раньше этого момента входят в период
export const periodStart = (days: number | null, now: number): number | null => (days === null ? null : now - days * DAY_MS);

export const inPeriod = <T extends Pick<AdminCoinRecord, 'createdAt'>>(
  records: readonly T[],
  days: number | null,
  now: number,
): T[] => {
  const start = periodStart(days, now);
  return start === null ? [...records] : records.filter((record) => new Date(record.createdAt).getTime() >= start);
};
