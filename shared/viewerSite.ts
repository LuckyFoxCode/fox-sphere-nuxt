// Сайт для зрителей: что лежит в сессии зрителя и как проверяется то, что пришло от Twitch.

export type ViewerUser = {
  twitchId: string;
  // Ник из чата (login), строчными
  login: string;
  // Имя, как зритель его написал на Twitch; пусто — берём login
  displayName: string;
  // Адрес аватарки на CDN Twitch; пусто — рисуем кружок с первой буквой
  avatar: string;
};

// Что видит страница: без twitchId. Админ — тот же аккаунт, что и в админке
export type ViewerSessionInfo = {
  user: { login: string; displayName: string; avatar: string; isAdmin: boolean } | null;
};

// Аватарки Twitch лежат на *.jtvnw.net. Всё остальное в cookie не берём: чужой адрес в <img> — это слежка
export const safeAvatarUrl = (value: unknown): string => {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.endsWith('.jtvnw.net') ? url.toString() : '';
  } catch {
    return '';
  }
};

// Первая буква для кружка, если аватарки нет
export const avatarLetter = (name: string): string => (name.trim()[0] ?? '?').toUpperCase();

// Причины отказа при входе приходят кодом, а не текстом: чужая ссылка не подставит свой
export const VIEWER_LOGIN_ERRORS: Record<string, string> = {
  denied: 'Вход в Twitch отменён.',
  state: 'Вход не завершён. Попробуйте ещё раз.',
  twitch: 'Twitch не подтвердил вход. Попробуйте ещё раз чуть позже.',
  setup: 'Вход на сайте пока не настроен.',
};
