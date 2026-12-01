import type { AchievementCounters } from './achievements';
import type { AdminTextCommand } from './commands';
import type { AdminEconomy } from './economyStats';
import type { Lang } from './i18n';
import type { AdminCoinRecord, AdminViewerDetails } from './viewers';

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

// --- Публичные данные для страниц сайта (`/api/public/*`) ---
// Здесь только то, что можно показать любому посетителю: ответ собирается по списку полей, а не копией админского.
export type PublicTextCommand = { name: string; aliases: string[] };
export type PublicInfo = { prefix: string; botLang: Lang; textCommands: PublicTextCommand[] };

// Включённые текстовые команды: только имя и алиасы. Тексты ответов, кулдауны и состояние остаются в админке
export const publicTextCommands = (commands: readonly AdminTextCommand[]): PublicTextCommand[] =>
  commands.filter((command) => command.enabled).map(({ name, aliases }) => ({ name, aliases: [...aliases] }));

// Ссылки админских карточек игр на сайте: переход к командам остаётся, ссылки в админку убираются
export const siteLinkFor = (to: string): string | null => {
  if (to.startsWith('/admin/commands')) return to.replace('/admin/commands', '/commands');
  return to.startsWith('/admin') ? null : to;
};

// --- Зрители и экономика на сайте ---
// Каждый тип ниже перечисляет поля явно: твитч-ID, токены, история чужих монет и флаги бота сюда не попадают.

export type PublicViewer = {
  username: string;
  lvl: number;
  xp: number;
  coins: number;
  isStreamer: boolean;
  isBot: boolean;
  isMod: boolean;
  isSubscriber: boolean;
  isFounder: boolean;
  isPermanentVip: boolean;
  isLuckyVip: boolean;
  hasTicket: boolean;
  // Фолловеров знает только бот; сайт его не спрашивает (метки AdminViewerBadges принимают null)
  isFollower: null;
};

export type PublicViewers = { viewers: PublicViewer[]; hiddenCount: number };

export type PublicViewerProfile = {
  viewer: PublicViewer;
  // Аватарка Twitch (https, *.jtvnw.net) или пусто — тогда рисуется буква
  avatar: string;
  createdAt: string;
  lastXpAt: string | null;
  spinsCount: number;
  totalWin: number;
  totalLoss: number;
  goldenBeers: number;
  xpThisWeek: number;
  counters: AchievementCounters;
  streaks: { value: number; createdAt: string }[];
  heroes: AdminViewerDetails['heroes'];
};

// Своя страница: профиль (null — зритель в базе ещё не появился, то есть не писал в чат), флаг скрытия и свои операции
export type MeProfile = { profile: PublicViewerProfile | null; hideProfile: boolean; history: AdminCoinRecord[] };

export type PublicTop = { username: string; hidden: boolean; amount: number };
export type PublicEconomy = Omit<AdminEconomy, 'topEarned' | 'topSpent'> & {
  topEarned: PublicTop[];
  topSpent: PublicTop[];
};

export const HIDDEN_VIEWER_NAME = 'Скрытый зритель';

type ViewerLike = {
  twitchId: string;
  username: string;
  lvl: number;
  xp: number;
  coins: number;
  isMod: boolean;
  isSubscriber: boolean;
  isFounder: boolean;
  isPermanentVip: boolean;
  isLuckyVip: boolean;
  hasTicket: boolean;
};

// Зритель для сайта: поля перечислены вручную, поэтому лишнее из базы (twitchId, время активности) не просочится
export const toPublicViewer = (viewer: ViewerLike, streamerId?: string, botId?: string): PublicViewer => ({
  username: viewer.username,
  lvl: viewer.lvl,
  xp: viewer.xp,
  coins: viewer.coins,
  isStreamer: viewer.twitchId === streamerId,
  isBot: viewer.twitchId === botId && botId !== streamerId,
  isMod: viewer.isMod,
  isSubscriber: viewer.isSubscriber,
  isFounder: viewer.isFounder,
  isPermanentVip: viewer.isPermanentVip,
  isLuckyVip: viewer.isLuckyVip,
  hasTicket: viewer.hasTicket,
  isFollower: null,
});

// Топ экономики: скрытый зритель остаётся в строке, но без ника и без ссылки на профиль
export const toPublicTop = (
  list: readonly { viewerId: number; username: string; amount: number }[],
  hiddenIds: ReadonlySet<number>,
): PublicTop[] =>
  list.map(({ viewerId, username, amount }) =>
    hiddenIds.has(viewerId) ? { username: HIDDEN_VIEWER_NAME, hidden: true, amount } : { username, hidden: false, amount },
  );

// Зритель по нику из адреса: регистр не важен. Скрытый и несуществующий неотличимы (null)
export const findViewerByName = <T extends { username: string; hideProfile: boolean }>(
  list: readonly T[],
  name: string,
): T | null => {
  const needle = name.trim().replace(/^@/, '').toLowerCase();
  if (!needle) return null;
  const found = list.find((viewer) => viewer.username.toLowerCase() === needle);
  return found && !found.hideProfile ? found : null;
};

// Статус эфира на главной. live: null — Twitch не ответил, статус неизвестен (показываем нейтрально, не «офлайн»)
export type PublicStream = { live: boolean | null; title: string; game: string; viewers: number; startedAt: string };

export const UNKNOWN_STREAM: PublicStream = { live: null, title: '', game: '', viewers: 0, startedAt: '' };
export const OFFLINE_STREAM: PublicStream = { live: false, title: '', game: '', viewers: 0, startedAt: '' };

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');

// Первая строка ответа Twitch Get Streams (или её отсутствие) в публичный вид. Только эти поля, остального Twitch не отдаём
export const toPublicStream = (row: unknown): PublicStream => {
  const stream = (row ?? null) as Record<string, unknown> | null;
  if (!stream || stream.type !== 'live') return OFFLINE_STREAM;
  const viewers = Number(stream.viewer_count);
  return {
    live: true,
    title: text(stream.title, 140),
    game: text(stream.game_name, 80),
    viewers: Number.isFinite(viewers) && viewers > 0 ? Math.trunc(viewers) : 0,
    startedAt: text(stream.started_at, 40),
  };
};
