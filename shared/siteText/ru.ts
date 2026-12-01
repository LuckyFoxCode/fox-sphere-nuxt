// Тексты сайта для зрителей, русский — основной язык: новые ключи сначала сюда, потом в en.ts и uk.ts.
// Склоняемые слова — массивы форм (см. `plural` в shared/siteLocale.ts), подстановки — `{имя}`.
export const ru = {
  nav: { home: 'Главная', commands: 'Команды', games: 'Игры', heroes: 'Герои', economy: 'Экономика', viewers: 'Зрители' },
  header: {
    homeAria: 'Fox Sphere, главная',
    sections: 'Разделы',
    sectionsDescription: 'Разделы сайта Fox Sphere',
    openMenu: 'Открыть меню разделов',
    watchOnTwitch: 'Смотреть на Twitch',
    login: 'Войти',
    loginAria: 'Войти через Twitch',
    menuOf: 'Меню: {name}',
    myProfile: 'Мой профиль',
    manage: 'Управление',
    logout: 'Выйти',
    language: 'Язык сайта',
  },
  footer: {
    madeWith: 'Сделано с',
    inUkraine: 'в Украине, автор',
    notAffiliated: 'Не связан с Twitch',
    privacy: 'Конфиденциальность',
    links: 'Ссылки',
  },
  banner: {
    title: 'С Новым годом!',
    until: 'До {year}',
    started: 'С {year} годом!',
    wish: 'Хорошего года и побольше монет.',
    daysLeft: ['остался {n} день', 'осталось {n} дня', 'осталось {n} дней'],
    days: ['день', 'дня', 'дней'],
    new: 'Новый',
  },
  home: {
    tagline: 'Сайт Twitch-канала luckyfoxcode: команды бота, игры, герои и экономика чата. Смотреть можно без входа.',
    live: 'Сейчас в эфире',
    offline: 'Сейчас офлайн',
    unknown: 'Статус эфира неизвестен',
    noTitle: 'Без названия',
    noGame: 'Игра не указана',
    watching: '{n} смотрят',
    watch: 'Смотреть',
    offlineText: 'Эфира нет. Загляните позже или напишите в чат на Twitch.',
    unknownText: 'Откройте Twitch, чтобы проверить самим.',
    topTitle: 'Топ-5 по монетам',
    allViewers: 'Все зрители',
    nobody: 'Пока никого нет.',
    economyTitle: 'Экономика в цифрах',
    more: 'Подробнее',
    circulation: 'В обороте',
    holders: ['у {n} зрителя', 'у {n} зрителей', 'у {n} зрителей'],
    earned30: 'Пришло за 30 дней',
    howTitle: 'Как это работает',
    steps: [
      { title: 'Пишите в чат', text: 'За сообщения и просмотры идут XP, растёт уровень.' },
      { title: 'Копите монеты', text: 'Монеты дают активность, награды и игры на стриме.' },
      { title: 'Тратьте и играйте', text: 'Рулетка, рыбалка, башня, дуэли и герои с магазином.' },
    ],
    profileNote: 'Свой профиль виден всем по умолчанию, но его можно скрыть в настройках.',
    loginLink: 'Войти через Twitch',
    openProfile: 'Открыть мой профиль',
  },
};

// Тип без привязки к русским значениям: en.ts и uk.ts обязаны иметь те же ключи
type Widen<T> = T extends string ? string : T extends readonly (infer U)[] ? Widen<U>[] : { [K in keyof T]: Widen<T[K]> };
export type SiteText = Widen<typeof ru>;
