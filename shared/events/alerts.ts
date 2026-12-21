import type { Lang } from '../i18n';

// Алерты (сцена /overlay/scene). Имена событий и поля follow, raid и reward — как в старом fox-sphere.
export type FollowPayload = {
  userId: string;
  username: string;
};

export type RaidPayload = {
  raiderId: string;
  raiderName: string;
  viewers: number;
};

export type RewardRedeemPayload = {
  userId: string;
  username: string;
  rewardTitle: string;
  redemptionId: string;
  // id награды в Twitch: по нему опознаются особые награды (shared/economy.ts); в эмуляторе может не быть
  rewardId?: string;
  // текст, который зритель ввёл в поле награды (например, ссылка или название трека для Song Request)
  userInput?: string;
};

// Уровень подписки в обозначениях Twitch: 1000 — первый, 2000 — второй, 3000 — третий
export type SubTier = '1000' | '2000' | '3000';

// Подписки (в старом проекте таких алертов не было). `new` — первая подписка, `resub` — продление,
// которым зритель поделился в чате (`months` — всего месяцев), `gift` — подарок `amount` подписок,
// `username: null` — анонимный. Получатели подарка отдельных событий не дают.
export type SubPayload =
  | { kind: 'new'; userId: string; username: string; tier: SubTier }
  | {
      kind: 'resub';
      userId: string;
      username: string;
      tier: SubTier;
      months: number;
    }
  | { kind: 'gift'; username: string | null; tier: SubTier; amount: number };

// Bits (cheer): `bits` — сколько отправлено, `username: null` — анонимно. Текст сообщения в алерт не идёт.
export type BitsPayload = { username: string | null; bits: number };

// Watch streak (рубеж стрика, по которому есть награда). `streakValue` — сколько стримов подряд,
// `xpAwarded` и `coinsAwarded` — что начислено (0, если выплаты не было), `isRepeat` — рубеж этот
// зритель уже брал раньше: выплата вдвое меньше, а на наклейке нет метки «new».
export type WatchStreakPayload = {
  userId: string;
  username: string;
  streakValue: number;
  xpAwarded: number;
  coinsAwarded: number;
  isRepeat: boolean;
};

// Сундук из рыбалки: `coinAmount` монет ушли в банк рулетки, сам банк приходит отдельно
// (`stream:jackpot-updated`). `lang` — язык бота, на нём подписи алерта.
export type FishingChestPayload = {
  userId: string;
  username: string;
  coinAmount: number;
  lang: Lang;
};

// Новый уровень зрителя (любой источник XP: чат, рыбалка, рулетка, награды за стрик). `newLevel` — уже
// записанный в базу уровень, `fromLevel` — прежний (XP может перескочить несколько уровней), `xp` — весь
// накопленный XP зрителя (полоса до следующего уровня). `heroId` и `heroLevel` — активный герой и его
// уровень; без героя карточка рисуется без портрета и статов.
export type UserLevelUpPayload = {
  userId: string;
  username: string;
  newLevel: number;
  fromLevel: number;
  xp: number;
  heroId?: string;
  heroLevel?: number;
};

// Новый уровень героя зрителя (фрукт роста или опыт из башни). Показывается наклейкой с портретом героя
export type HeroLevelUpPayload = {
  userId: string;
  username: string;
  heroId: string;
  fromLevel: number;
  newLevel: number;
};

// Новая ступень ачивки зрителя (shared/achievements.ts). Ничего не хранится: бот сравнивает ступени до и после
// действия. Название, значок и арт оверлей берёт из каталога по `category`. Стрик и золотое пиво сюда не
// попадают: у них свои алерты (ACHIEVEMENTS_WITH_OWN_ALERT)
export type AchievementUnlockedPayload = {
  userId: string;
  username: string;
  /** Id категории каталога: `jackpot`, `tower-boss` и так далее */
  category: string;
  /** Взятая ступень, 1..число порогов */
  level: number;
  /** Ступень, с которой пришли: больше 0 при прыжке через несколько порогов */
  fromLevel: number;
  /** 1..5 */
  rarity: number;
  /** Значение счётчика */
  value: number;
};

// VIP, выданный командой `!addvip`. Поля те же, что у `twitch:add-vip` в старом fox-sphere, но
// `twitchId` назван `userId`, как у остальных алертов. Снятие VIP алерта не даёт.
export type AddVipPayload = {
  userId: string;
  username: string;
};

// Золотое пиво из `!pivo` (5%). Поля те же, что у `twitch:golden-beer` в старом fox-sphere, без
// `displayName`: ник один, как у остальных алертов. `goldenBeers` — счётчик за всё время,
// `tier` — ступень 1..5 по нему (shared/pivo.ts), `isNewTier` — этим пивом ступень выросла.
export type GoldenBeerPayload = {
  userId: string;
  username: string;
  goldenBeers: number;
  tier: number;
  isNewTier: boolean;
};
