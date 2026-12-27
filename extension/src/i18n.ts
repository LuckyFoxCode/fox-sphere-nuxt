// Локальный словарь интерфейса расширения (ru / en / uk).
// Живёт внутри `extension/`, чтобы не тянуть весь `shared/siteText/` в `.zip`.
import type { ExtErrorCode, ExtErrorResponse } from '../../shared/extension';

export type ExtLocale = 'ru' | 'en' | 'uk';
export type HeroRoleKey = 'tank' | 'assassin' | 'fighter' | 'mage' | 'ranger';

const LOCALE_STORAGE_KEY = 'fox-sphere-ext-locale';

export const LOCALES: readonly ExtLocale[] = ['ru', 'en', 'uk'];

export const LOCALE_SHORT: Record<ExtLocale, string> = {
  ru: 'RU',
  en: 'EN',
  uk: 'UK',
};

export function detectInitialLocale(twitchLang?: string | null): ExtLocale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'ru' || saved === 'en' || saved === 'uk') return saved;
  } catch {
    // localStorage может быть ограничен в sandboxed iframe
  }
  const candidates = [twitchLang, ...(navigator.languages ?? []), navigator.language];
  for (const raw of candidates) {
    if (!raw) continue;
    const code = raw.toLowerCase().split('-')[0];
    if (code === 'ru' || code === 'en' || code === 'uk') return code;
  }
  return 'en';
}

export function saveLocale(locale: ExtLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage restrictions
  }
}

export function formatNumber(value: number, locale: ExtLocale): string {
  const intl = locale === 'ru' ? 'ru-RU' : locale === 'uk' ? 'uk-UA' : 'en-US';
  return value.toLocaleString(intl);
}

export function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? String(params[key]) : match));
}

export interface ExtMessages {
  brand: string;
  openOverlay: string;
  closeOverlay: string;
  refresh: string;
  tabs: {
    shop: string;
    heroes: string;
    profile: string;
  };
  shareBanner: {
    title: string;
    body: string;
    cta: string;
    waiting: string;
  };
  notRegistered: {
    title: string;
    body: string;
    retry: string;
  };
  errorBox: {
    retry: string;
  };
  roles: Record<HeroRoleKey, string>;
  access: {
    sub: string;
    mod: string;
    supermod: string;
  };
  shop: {
    searchPlaceholder: string;
    filterAll: string;
    fruitTitle: string;
    fruitSub: string;
    fruitMax: string;
    fruitBuy: string;
    fruitNeedShare: string;
    buy: string;
    confirm: string;
    cancel: string;
    free: string;
    owned: string;
    equipped: string;
    needMore: string;
    available: string;
    roleBonusTitle: string;
    roleBonusHint: string;
    emptySearch: string;
    resetFilters: string;
    evolutionBadge: string;
    ascendBadge: string;
    passiveLabel: string;
  };
  heroes: {
    emptyTitle: string;
    emptyBody: string;
    equip: string;
    equipped: string;
    levelLabel: string;
    maxLevel: string;
    towerFloor: string;
    fruitBtn: string;
    skinLabel: string;
    skinAuto: string;
    skinLv: string;
    skinLocked: string;
    ascendLabel: string;
    ascendBtn: string;
    ascendConfirm: string;
    ascendNeedLv: string;
    ascendMax: string;
    roleExpired: string;
    roleHint: string;
    passiveTier: string;
    xpProgress: string;
  };
  profile: {
    level: string;
    coins: string;
    xp: string;
    roles: {
      broadcaster: string;
      mod: string;
      vip: string;
      sub: string;
      founder: string;
    };
    statsTitle: string;
    towerBest: string;
    duels: string;
    duelWinsLosses: string;
    botDuels: string;
    botStreak: string;
    bosses: string;
    bossWinsFights: string;
    spins: string;
    streak: string;
    achievementsTitle: string;
    achievementsEmpty: string;
    language: string;
    openSite: string;
    privacy: string;
    roleFreshHint: string;
  };
  toast: {
    boughtHero: string;
    boughtFruit: string;
    equippedHero: string;
    changedSkin: string;
    ascendedHero: string;
  };
  errors: Record<ExtErrorCode, string>;
}

const RU: ExtMessages = {
  brand: 'Fox Sphere',
  openOverlay: 'Открыть Fox Sphere',
  closeOverlay: 'Закрыть',
  refresh: 'Обновить',
  tabs: {
    shop: 'Магазин',
    heroes: 'Мои герои',
    profile: 'Профиль',
  },
  shareBanner: {
    title: 'Режим витрины',
    body: 'Поделись Twitch ID, чтобы покупать героев, прокачивать их и видеть свой профиль.',
    cta: 'Поделиться ID',
    waiting: 'Ожидание авторизации Twitch…',
  },
  notRegistered: {
    title: 'Ты ещё не в базе канала',
    body: 'Напиши любое сообщение в чат стрима, чтобы создать профиль и получить стартового героя, затем нажми «Обновить».',
    retry: 'Обновить',
  },
  errorBox: {
    retry: 'Повторить',
  },
  roles: {
    tank: 'Танк',
    assassin: 'Ассасин',
    fighter: 'Боец',
    mage: 'Маг',
    ranger: 'Стрелок',
  },
  access: {
    sub: 'Для сабов',
    mod: 'Для модов',
    supermod: 'Особый',
  },
  shop: {
    searchPlaceholder: 'Поиск героя…',
    filterAll: 'Все',
    fruitTitle: 'Фрукт роста',
    fruitSub: 'Lv {from} → Lv {to}',
    fruitMax: 'Максимальный уровень',
    fruitBuy: 'Купить · {price}',
    fruitNeedShare: 'Войти для прокачки',
    buy: 'Купить · {price}',
    confirm: 'Да, {price}',
    cancel: 'Отмена',
    free: 'Бесплатно',
    owned: 'Куплен',
    equipped: 'Надет',
    needMore: 'Не хватает {n}',
    available: 'Доступен',
    roleBonusTitle: 'Бонусные герои за роль',
    roleBonusHint: 'Бесплатны, пока активна подписка или роль. Если только что подписался — напиши в чат.',
    emptySearch: 'По этому фильтру герои не найдены.',
    resetFilters: 'Сбросить фильтр',
    evolutionBadge: 'Эволюции',
    ascendBadge: '★ Возвышение',
    passiveLabel: 'Пассивка',
  },
  heroes: {
    emptyTitle: 'Героев пока нет',
    emptyBody: 'Поделись Twitch ID и напиши сообщение в чат, чтобы открыть коллекцию.',
    equip: 'Надеть',
    equipped: 'Надет',
    levelLabel: 'Lv {lvl}',
    maxLevel: 'Макс. уровень',
    towerFloor: 'Башня: {floor}',
    fruitBtn: 'Фрукт · {price}',
    skinLabel: 'Облик',
    skinAuto: 'Авто',
    skinLv: 'Lv {lv}',
    skinLocked: 'с Lv {lv}',
    ascendLabel: 'Возвышение',
    ascendBtn: 'Возвысить {stars} · {price}',
    ascendConfirm: 'Да, {stars} ({price})',
    ascendNeedLv: 'Нужен Lv {lv}',
    ascendMax: 'Макс. возвышение ★★',
    roleExpired: 'Роль неактивна — прогресс сохранён',
    roleHint: 'Только что подписался? Напиши любое сообщение в чат.',
    passiveTier: 'Тир {tier}',
    xpProgress: '{xp} / {max} XP',
  },
  profile: {
    level: 'Уровень {lvl}',
    coins: 'монет',
    xp: '{xp} / {max} XP',
    roles: {
      broadcaster: 'Стример',
      mod: 'Мод',
      vip: 'VIP',
      sub: 'Саб',
      founder: 'Основатель',
    },
    statsTitle: 'Статистика',
    towerBest: 'Башня (рекорд)',
    duels: 'Дуэли',
    duelWinsLosses: '{w} поб. / {l} пор.',
    botDuels: 'С ботом',
    botStreak: '{w} поб. · серия {s}',
    bosses: 'Рейд-боссы',
    bossWinsFights: '{w} / {f}',
    spins: 'Рулетка',
    streak: 'Лучший стрик',
    achievementsTitle: 'Достижения',
    achievementsEmpty: 'Пока нет открытых ачивок. Участвуй в играх и стриках!',
    language: 'Язык',
    openSite: 'Сайт',
    privacy: 'Приватность',
    roleFreshHint: 'Если только что подписался — напиши сообщение в чат, чтобы статус обновился.',
  },
  toast: {
    boughtHero: 'Герой «{name}» куплен!',
    boughtFruit: '{name} вырос до Lv {lvl}!',
    equippedHero: 'Надет герой «{name}»',
    changedSkin: 'Облик обновлён',
    ascendedHero: '{name} возвышен до {stars}!',
  },
  errors: {
    UNCONFIGURED: 'Сервер расширения не настроен.',
    UNAUTHORIZED: 'Не удалось подтвердить сессию Twitch. Попробуй обновить.',
    ID_SHARE_REQUIRED: 'Поделись Twitch ID для этого действия.',
    VIEWER_NOT_FOUND: 'Профиль не найден. Напиши сообщение в чат стрима.',
    RATE_LIMITED: 'Слишком много запросов. Подожди пару секунд.',
    INVALID_REQUEST: 'Некорректный запрос.',
    BOT_UNAVAILABLE: 'Бот сейчас недоступен. Попробуй чуть позже.',
    INTERNAL_ERROR: 'Ошибка сети или сервера. Попробуй ещё раз.',
    UNKNOWN_HERO: 'Герой не найден.',
    HERO_NOT_RELEASED: 'Этот герой ещё не открыт для покупки.',
    ROLE_ONLY_HERO: 'Этого героя нельзя купить — он выдаётся за роль.',
    ALREADY_OWNED: 'Этот герой уже куплен.',
    INSUFFICIENT_FUNDS: 'Не хватает {n} монет.',
    MAX_LEVEL: 'Герой уже на максимальном уровне.',
    ACCESS_DENIED: 'Нужна активная подписка или роль. Если только что подписался — напиши в чат.',
    NOT_OWNED: 'Сначала купи этого героя.',
    ALREADY_ACTIVE: 'Этот герой уже надет.',
    NO_EVOLUTIONS: 'У этого героя нет альтернативных обликов.',
    INVALID_SKIN_TIER: 'Неверный облик.',
    SKIN_LOCKED: 'Этот облик пока закрыт — нужен более высокий уровень.',
    ASCEND_NOT_ELIGIBLE: 'Возвышение доступно только базовым героям.',
    ASCEND_NEED_LEVEL: 'Для возвышения нужен Lv {lv}.',
    ASCEND_MAX: 'Герой уже достиг максимального возвышения.',
  },
};

const EN: ExtMessages = {
  brand: 'Fox Sphere',
  openOverlay: 'Open Fox Sphere',
  closeOverlay: 'Close',
  refresh: 'Refresh',
  tabs: {
    shop: 'Shop',
    heroes: 'My Heroes',
    profile: 'Profile',
  },
  shareBanner: {
    title: 'Preview Mode',
    body: 'Share your Twitch ID to buy heroes, level them up, and view your profile.',
    cta: 'Share ID',
    waiting: 'Waiting for Twitch auth…',
  },
  notRegistered: {
    title: 'Not in channel records yet',
    body: 'Send any message in stream chat to create your profile and unlock your starter hero, then hit Refresh.',
    retry: 'Refresh',
  },
  errorBox: {
    retry: 'Retry',
  },
  roles: {
    tank: 'Tank',
    assassin: 'Assassin',
    fighter: 'Fighter',
    mage: 'Mage',
    ranger: 'Ranger',
  },
  access: {
    sub: 'Sub only',
    mod: 'Mod only',
    supermod: 'Special',
  },
  shop: {
    searchPlaceholder: 'Search hero…',
    filterAll: 'All',
    fruitTitle: 'Growth Fruit',
    fruitSub: 'Lv {from} → Lv {to}',
    fruitMax: 'Max level reached',
    fruitBuy: 'Buy · {price}',
    fruitNeedShare: 'Share ID to level up',
    buy: 'Buy · {price}',
    confirm: 'Yes, {price}',
    cancel: 'Cancel',
    free: 'Free',
    owned: 'Owned',
    equipped: 'Equipped',
    needMore: 'Need {n} more',
    available: 'Available',
    roleBonusTitle: 'Role Bonus Heroes',
    roleBonusHint: 'Free while your sub or role is active. Just subscribed? Send a chat message.',
    emptySearch: 'No heroes match your filter.',
    resetFilters: 'Reset filter',
    evolutionBadge: 'Evolutions',
    ascendBadge: '★ Ascend',
    passiveLabel: 'Passive',
  },
  heroes: {
    emptyTitle: 'No heroes yet',
    emptyBody: 'Share your Twitch ID and chat once to start your collection.',
    equip: 'Equip',
    equipped: 'Equipped',
    levelLabel: 'Lv {lvl}',
    maxLevel: 'Max level',
    towerFloor: 'Tower: {floor}',
    fruitBtn: 'Fruit · {price}',
    skinLabel: 'Skin',
    skinAuto: 'Auto',
    skinLv: 'Lv {lv}',
    skinLocked: 'at Lv {lv}',
    ascendLabel: 'Ascension',
    ascendBtn: 'Ascend {stars} · {price}',
    ascendConfirm: 'Yes, {stars} ({price})',
    ascendNeedLv: 'Requires Lv {lv}',
    ascendMax: 'Max ascension ★★',
    roleExpired: 'Role inactive — progress saved',
    roleHint: 'Just subscribed? Send any message in chat.',
    passiveTier: 'Tier {tier}',
    xpProgress: '{xp} / {max} XP',
  },
  profile: {
    level: 'Level {lvl}',
    coins: 'coins',
    xp: '{xp} / {max} XP',
    roles: {
      broadcaster: 'Broadcaster',
      mod: 'Mod',
      vip: 'VIP',
      sub: 'Sub',
      founder: 'Founder',
    },
    statsTitle: 'Stats',
    towerBest: 'Tower Best',
    duels: 'Duels',
    duelWinsLosses: '{w}W / {l}L',
    botDuels: 'Bot Duels',
    botStreak: '{w}W · streak {s}',
    bosses: 'Raid Bosses',
    bossWinsFights: '{w} / {f}',
    spins: 'Roulette',
    streak: 'Best Streak',
    achievementsTitle: 'Achievements',
    achievementsEmpty: 'No achievements yet. Play games and build your watch streak!',
    language: 'Language',
    openSite: 'Website',
    privacy: 'Privacy',
    roleFreshHint: 'Just subscribed? Send a chat message so your role updates.',
  },
  toast: {
    boughtHero: 'Unlocked {name}!',
    boughtFruit: '{name} reached Lv {lvl}!',
    equippedHero: 'Equipped {name}',
    changedSkin: 'Skin updated',
    ascendedHero: '{name} ascended to {stars}!',
  },
  errors: {
    UNCONFIGURED: 'Extension backend is not configured.',
    UNAUTHORIZED: 'Could not verify your Twitch session. Please refresh.',
    ID_SHARE_REQUIRED: 'Share your Twitch ID to perform this action.',
    VIEWER_NOT_FOUND: 'Profile not found. Send a message in stream chat first.',
    RATE_LIMITED: 'Too many requests. Please wait a moment.',
    INVALID_REQUEST: 'Invalid request.',
    BOT_UNAVAILABLE: 'Bot is currently unavailable. Try again shortly.',
    INTERNAL_ERROR: 'Network or server error. Please try again.',
    UNKNOWN_HERO: 'Hero not found.',
    HERO_NOT_RELEASED: 'This hero is not released yet.',
    ROLE_ONLY_HERO: 'This hero is granted by role and cannot be bought.',
    ALREADY_OWNED: 'You already own this hero.',
    INSUFFICIENT_FUNDS: 'Need {n} more coins.',
    MAX_LEVEL: 'This hero is already at max level.',
    ACCESS_DENIED: 'Requires an active sub or role. Just subscribed? Send a message in chat.',
    NOT_OWNED: 'Buy this hero first.',
    ALREADY_ACTIVE: 'This hero is already equipped.',
    NO_EVOLUTIONS: 'This hero has no alternate skins.',
    INVALID_SKIN_TIER: 'Invalid skin selection.',
    SKIN_LOCKED: 'This skin is locked — level up to unlock it.',
    ASCEND_NOT_ELIGIBLE: 'Only basic heroes can ascend.',
    ASCEND_NEED_LEVEL: 'Reach Lv {lv} to ascend.',
    ASCEND_MAX: 'Already at max ascension.',
  },
};

const UK: ExtMessages = {
  brand: 'Fox Sphere',
  openOverlay: 'Відкрити Fox Sphere',
  closeOverlay: 'Закрити',
  refresh: 'Оновити',
  tabs: {
    shop: 'Магазин',
    heroes: 'Мої герої',
    profile: 'Профіль',
  },
  shareBanner: {
    title: 'Режим вітрини',
    body: 'Поділися Twitch ID, щоб купувати героїв, прокачувати їх і бачити свій профіль.',
    cta: 'Поділитися ID',
    waiting: 'Очікування авторизації Twitch…',
  },
  notRegistered: {
    title: 'Тебе ще немає в базі каналу',
    body: 'Напиши будь-яке повідомлення в чат стріму, щоб створити профіль і отримати стартового героя, потім натисни «Оновити».',
    retry: 'Оновити',
  },
  errorBox: {
    retry: 'Повторити',
  },
  roles: {
    tank: 'Танк',
    assassin: 'Асасин',
    fighter: 'Боєць',
    mage: 'Маг',
    ranger: 'Стрілець',
  },
  access: {
    sub: 'Для сабів',
    mod: 'Для модів',
    supermod: 'Особливий',
  },
  shop: {
    searchPlaceholder: 'Пошук героя…',
    filterAll: 'Усі',
    fruitTitle: 'Фрукт росту',
    fruitSub: 'Lv {from} → Lv {to}',
    fruitMax: 'Максимальний рівень',
    fruitBuy: 'Купити · {price}',
    fruitNeedShare: 'Увійти для прокачки',
    buy: 'Купити · {price}',
    confirm: 'Так, {price}',
    cancel: 'Скасувати',
    free: 'Безкоштовно',
    owned: 'Куплено',
    equipped: 'Надягнуто',
    needMore: 'Не вистачає {n}',
    available: 'Доступний',
    roleBonusTitle: 'Бонусні герої за роль',
    roleBonusHint: 'Безкоштовні, поки активна підписка або роль. Щойно підписався — напиши в чат.',
    emptySearch: 'За цим фільтром героїв не знайдено.',
    resetFilters: 'Скинути фільтр',
    evolutionBadge: 'Еволюції',
    ascendBadge: '★ Вознесіння',
    passiveLabel: 'Пасивка',
  },
  heroes: {
    emptyTitle: 'Героїв поки немає',
    emptyBody: 'Поділися Twitch ID і напиши повідомлення в чат, щоб відкрити колекцію.',
    equip: 'Надягнути',
    equipped: 'Надягнуто',
    levelLabel: 'Lv {lvl}',
    maxLevel: 'Макс. рівень',
    towerFloor: 'Вежа: {floor}',
    fruitBtn: 'Фрукт · {price}',
    skinLabel: 'Образ',
    skinAuto: 'Авто',
    skinLv: 'Lv {lv}',
    skinLocked: 'з Lv {lv}',
    ascendLabel: 'Вознесіння',
    ascendBtn: 'Вознести {stars} · {price}',
    ascendConfirm: 'Так, {stars} ({price})',
    ascendNeedLv: 'Потрібен Lv {lv}',
    ascendMax: 'Макс. вознесіння ★★',
    roleExpired: 'Роль неактивна — прогрес збережено',
    roleHint: 'Щойно підписався? Напиши будь-яке повідомлення в чат.',
    passiveTier: 'Тір {tier}',
    xpProgress: '{xp} / {max} XP',
  },
  profile: {
    level: 'Рівень {lvl}',
    coins: 'монет',
    xp: '{xp} / {max} XP',
    roles: {
      broadcaster: 'Стрімер',
      mod: 'Мод',
      vip: 'VIP',
      sub: 'Саб',
      founder: 'Засновник',
    },
    statsTitle: 'Статистика',
    towerBest: 'Вежа (рекорд)',
    duels: 'Дуелі',
    duelWinsLosses: '{w} пер. / {l} пор.',
    botDuels: 'З ботом',
    botStreak: '{w} пер. · серія {s}',
    bosses: 'Рейд-боси',
    bossWinsFights: '{w} / {f}',
    spins: 'Рулетка',
    streak: 'Найкращий стрік',
    achievementsTitle: 'Досягнення',
    achievementsEmpty: 'Поки немає відкритих ачівок. Грай і тримай стрік!',
    language: 'Мова',
    openSite: 'Сайт',
    privacy: 'Приватність',
    roleFreshHint: 'Якщо щойно підписався — напиши повідомлення в чат, щоб статус оновився.',
  },
  toast: {
    boughtHero: 'Героя «{name}» куплено!',
    boughtFruit: '{name} виріс до Lv {lvl}!',
    equippedHero: 'Надягнуто героя «{name}»',
    changedSkin: 'Образ оновлено',
    ascendedHero: '{name} вознесено до {stars}!',
  },
  errors: {
    UNCONFIGURED: 'Сервер розширення не налаштовано.',
    UNAUTHORIZED: 'Не вдалося підтвердити сесію Twitch. Спробуй оновити.',
    ID_SHARE_REQUIRED: 'Поділися Twitch ID для цієї дії.',
    VIEWER_NOT_FOUND: 'Профіль не знайдено. Напиши повідомлення в чат стріму.',
    RATE_LIMITED: 'Забагато запитів. Зачекай кілька секунд.',
    INVALID_REQUEST: 'Некоректний запит.',
    BOT_UNAVAILABLE: 'Бот зараз недоступний. Спробуй трохи пізніше.',
    INTERNAL_ERROR: 'Помилка мережі або сервера. Спробуй ще раз.',
    UNKNOWN_HERO: 'Героя не знайдено.',
    HERO_NOT_RELEASED: 'Цей герой ще не відкритий для покупки.',
    ROLE_ONLY_HERO: 'Цього героя не можна купити — він видається за роль.',
    ALREADY_OWNED: 'Цей герой уже куплений.',
    INSUFFICIENT_FUNDS: 'Не вистачає {n} монет.',
    MAX_LEVEL: 'Герой уже на максимальному рівні.',
    ACCESS_DENIED: 'Потрібна активна підписка або роль. Якщо щойно підписався — напиши в чат.',
    NOT_OWNED: 'Спочатку купи цього героя.',
    ALREADY_ACTIVE: 'Цей герой уже надягнутий.',
    NO_EVOLUTIONS: 'У цього героя немає альтернативних образів.',
    INVALID_SKIN_TIER: 'Невірний образ.',
    SKIN_LOCKED: 'Цей образ поки закритий — потрібен вищий рівень.',
    ASCEND_NOT_ELIGIBLE: 'Вознесіння доступне лише базовим героям.',
    ASCEND_NEED_LEVEL: 'Для вознесіння потрібен Lv {lv}.',
    ASCEND_MAX: 'Герой уже досяг максимального вознесіння.',
  },
};

export const MESSAGES: Record<ExtLocale, ExtMessages> = { ru: RU, en: EN, uk: UK };

export function formatExtError(err: ExtErrorResponse, locale: ExtLocale): string {
  const dict = MESSAGES[locale];
  const tpl = dict.errors[err.code] ?? err.message;
  if (err.code === 'INSUFFICIENT_FUNDS' && err.details?.shortfall !== undefined) {
    return fill(tpl, { n: formatNumber(err.details.shortfall, locale) });
  }
  if (err.code === 'ASCEND_NEED_LEVEL' && err.details?.needLevel !== undefined) {
    return fill(tpl, { lv: err.details.needLevel });
  }
  return tpl;
}
