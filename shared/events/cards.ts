import type { ChatMessagePayload } from './chat';

// Карточка профиля из `!profile`: вид и раскладка как в старом fox-sphere. Роли, цвет ника и титул считаются
// так же, как в чате (app/utils/chat), поэтому флаги ролей здесь те же, что в `ChatMessagePayload`.
// `xp`, `startXp` и `maxXp` накопительные (формула shared/xp.ts): полоса идёт от порога прошлого уровня
// до порога текущего. Ачивки — shared/achievements.ts: `badges` — самые редкие (не больше PROFILE_BADGE_SLOTS),
// `earned` — сколько всего получено.
export type ProfileBadgePayload = {
  category: string;
  level: number;
  rarity: number;
  value: number;
};

// Окно магазина героев из `!shop`: каталог и цены оверлей берёт из shared/heroes.ts, а здесь только то, что
// зависит от зрителя, - сколько у него монет, кого он уже купил и кто надет. `prefix` - префикс команд бота
// (в dev `!t`), чтобы подсказка «как купить» на экране была рабочей.
export type ShopShowPayload = {
  userId: string;
  displayName: string;
  coins: number;
  ownedHeroIds: string[];
  activeHeroId: string | null;
  prefix: string;
  // Открытые покупные герои на момент команды (с учётом тумблеров админки)
  shopHeroIds?: string[];
};

// Карточка лидерборда за награду «Flex Leaderboard»: топ по XP и строка активировавшего, если он вне топа.
// `you` — null, когда зритель уже в `entries` (его строка там подсвечивается по `userId`) или не ранжируется.
export type LeaderboardEntryPayload = {
  rank: number;
  userId: string;
  username: string;
  lvl: number;
  xp: number;
};

export type LeaderboardShowPayload = {
  requesterId: string;
  requesterName: string;
  entries: LeaderboardEntryPayload[];
  you: LeaderboardEntryPayload | null;
};

export type ProfileShowPayload = {
  userId: string;
  username: string;
  displayName: string;
  // Цвет ника в чате Twitch
  color: string;
  lvl: number;
  xp: number;
  startXp: number;
  maxXp: number;
  coins: number;
  // Активный герой и его уровень: null, если зрителю герой не определён
  heroId: string | null;
  heroLevel: number | null;
  heroSkin?: string | null;
  // Возвышение активного базового героя: 0 — нет, 1 — ★, 2 — ★★
  heroAscension?: number;
  // Опыт героя внутри текущего уровня (до `heroXpToNext(heroLevel)`); null, если героя нет
  heroXp?: number | null;
  // Лучший стрик просмотров; null, если ни одной награды за стрик ещё не было
  bestStreak: number | null;
  goldenBeers: number;
  isBroadcaster: boolean;
  isMod: boolean;
  isFounder: boolean;
  isSubscriber: boolean;
  // Бейдж VIP в Twitch и VIP из базы (!addvip, лотерея); `isLuckyVip` — именно из лотереи
  isVip: boolean;
  isPermanentVip: boolean;
  isLuckyVip: boolean;
  isFollower: boolean;
  badges: ProfileBadgePayload[];
  earned: number;
  // Дуэли: титул за самую редкую дуэльную ачивку (null - пока нет), победы над зрителями и лучшая серия над ботом
  duel?: { title: string | null; wins: number; botBestStreak: number };
  // Покоритель Башни (towerBest >= 100): корона и титул Tower Conqueror
  towerConqueror?: boolean;
};
