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
