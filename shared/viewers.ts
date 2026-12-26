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
  // Аватарка Twitch (https, *.jtvnw.net) или пусто — тогда рисуется буква
  avatar: string;
  followersProblem: string;
  // Если зритель ранее фолловил, но отписался (по ChannelFollower); null — не отписывался или сейчас фолловит
  unfollowed: { followedAt: string; unfollowedAt: string } | null;
  spinsCount: number;
  totalWin: number;
  totalLoss: number;
  goldenBeers: number;
  xpThisWeek: number;
  // Из них считаются ачивки, как в боте; там же лучший стрик
  counters: AchievementCounters;
  // Награждённые стрики просмотров, новые сверху
  streaks: { value: number; createdAt: string }[];
  // towerFloor — этажей башни, пройденных именно этим героем; ascension — возвышение (0..2); since — когда куплен
  heroes: { id: string; name: string; level: number; ascension: number; active: boolean; towerFloor: number; since: string }[];
  // Все операции с монетами, новые сверху
  history: AdminCoinRecord[];
};

// Причины из CoinHistory (prisma/schema.prisma)
export const COIN_REASONS: Record<string, string> = {
  BOSS_REWARD: 'Награда за босса',
  TOWER_REWARD: 'Награда за башню',
  TOWER_HELPER_REWARD: 'Помощь на боссе Башни',
  TOWER_PARTY_BOT: 'Наёмник в Башню',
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
  HERO_ASCENSION: 'Возвышение героя',
  RAID_BOSS: 'Рейд-босс',
  DUEL_STAKE: 'Ставка в дуэли',
  DUEL_WIN: 'Победа в дуэли',
  DUEL_BOT_STAKE: 'Дуэль с ботом',
  DUEL_BOT_REFUND: 'Возврат за дуэль с ботом',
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
  { id: 'rewards', label: 'Награды', reasons: ['BOSS_REWARD', 'TOWER_REWARD', 'TOWER_HELPER_REWARD', 'WATCH_STREAK', 'FISH', 'LOTTERY'] },
  { id: 'purchases', label: 'Покупки', reasons: ['HERO_PURCHASE', 'FRUIT_PURCHASE', 'HERO_ASCENSION', 'TOWER_PARTY_BOT'] },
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

// Корзина графика: все операции одного отрезка времени сложены в одну точку
export type CoinBucket = {
  start: number;
  end: number;
  income: number;
  expense: number;
  count: number;
  // Баланс на конец отрезка; в пустом отрезке держится прежним
  balance: number;
};

const HOUR_MS = 3_600_000;
const BUCKET_SIZES_MS = [HOUR_MS, 3 * HOUR_MS, 6 * HOUR_MS, 12 * HOUR_MS, DAY_MS, 2 * DAY_MS, 7 * DAY_MS, 30 * DAY_MS] as const;

// Самый мелкий шаг, при котором на графике не больше maxBuckets столбиков
export const pickBucketSize = (span: number, maxBuckets = 36): number =>
  BUCKET_SIZES_MS.find((size) => span / size <= maxBuckets) ?? BUCKET_SIZES_MS[BUCKET_SIZES_MS.length - 1]!;

// records — от старых к новым, balanceAfter уже посчитан. Пустые отрезки тоже возвращаются, чтобы ось времени была ровной
export const bucketCoins = (
  records: readonly AdminCoinRecordWithBalance[],
  startBalance: number,
  from: number,
  to: number,
): { size: number; buckets: CoinBucket[] } => {
  const span = Math.max(to - from, 1);
  const size = pickBucketSize(span);
  const count = Math.max(1, Math.ceil(span / size));
  const buckets: CoinBucket[] = Array.from({ length: count }, (_, index) => ({
    start: from + index * size,
    end: Math.min(from + (index + 1) * size, to),
    income: 0,
    expense: 0,
    count: 0,
    balance: startBalance,
  }));
  for (const record of records) {
    const index = Math.min(count - 1, Math.max(0, Math.floor((new Date(record.createdAt).getTime() - from) / size)));
    const bucket = buckets[index]!;
    if (record.amount > 0) bucket.income += record.amount;
    else bucket.expense += -record.amount;
    bucket.count += 1;
    bucket.balance = record.balanceAfter;
  }
  let carried = startBalance;
  for (const bucket of buckets) {
    if (bucket.count === 0) bucket.balance = carried;
    else carried = bucket.balance;
  }
  return { size, buckets };
};
