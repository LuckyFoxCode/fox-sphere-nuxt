// Сессия зрителя: зашифрованная cookie (h3), как у админки, но отдельная и без прав.
// В ней только то, что нужно сайту: кто вошёл. Токен Twitch зрителя не сохраняем нигде.
import type { H3Event } from 'h3';
import { isUsableSecret } from '../../shared/admin';
import { safeAvatarUrl, type ViewerUser } from '../../shared/viewerSite';

const MAX_AGE_SECONDS = 30 * 24 * 3600;

const isHttps = (): boolean => (process.env.OVERLAY_URL ?? '').startsWith('https://');

// null — нет ADMIN_SESSION_SECRET: вход зрителей выключен (секрет общий с админкой, но cookie другая)
const sessionConfig = () => {
  const password = process.env.ADMIN_SESSION_SECRET;
  if (!isUsableSecret(password)) return null;
  const port = process.env.NITRO_PORT || process.env.PORT || '3000';
  return {
    name: `fox_viewer_${port}`,
    password,
    maxAge: MAX_AGE_SECONDS,
    sessionHeader: false as const,
    cookie: { httpOnly: true, sameSite: 'lax' as const, secure: isHttps(), path: '/' },
  };
};

export const isViewerLoginConfigured = (): boolean =>
  sessionConfig() !== null && Boolean(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_BOT_REDIRECT_URI);

export const getViewer = async (event: H3Event): Promise<ViewerUser | null> => {
  const config = sessionConfig();
  if (!config) return null;
  // Читаем cookie сами: useSession завёл бы новую сессию каждому гостю
  const sealed = getCookie(event, config.name);
  if (!sealed) return null;
  try {
    const { data } = await unsealSession(event, config, sealed);
    const { twitchId, login, displayName, avatar } = (data ?? {}) as Partial<ViewerUser>;
    if (typeof twitchId !== 'string' || !twitchId || typeof login !== 'string' || !login) return null;
    return {
      twitchId,
      login,
      displayName: typeof displayName === 'string' ? displayName : '',
      avatar: safeAvatarUrl(avatar),
    };
  } catch {
    // Просрочена, подделана или зашифрована другим секретом
    return null;
  }
};

export const createViewerSession = async (event: H3Event, user: ViewerUser): Promise<void> => {
  const config = sessionConfig();
  if (!config) throw createError({ statusCode: 503, statusMessage: 'Viewer login is not configured' });
  const session = await useSession<ViewerUser>(event, config);
  await session.update(user);
};

export const destroyViewerSession = async (event: H3Event): Promise<void> => {
  const config = sessionConfig();
  if (config) await clearSession(event, config);
};

// Имя и аватарка из Twitch. Вызов Get Users работает с любым токеном, права не нужны.
// Не получилось — не беда: войдём с ником из validate и кружком с буквой.
export const fetchTwitchProfile = async (
  accessToken: string,
  clientId: string,
  twitchId: string,
): Promise<{ displayName: string; avatar: string }> => {
  try {
    const { data } = await $fetch<{ data: { display_name?: string; profile_image_url?: string }[] }>(
      'https://api.twitch.tv/helix/users',
      { query: { id: twitchId }, headers: { Authorization: `Bearer ${accessToken}`, 'Client-Id': clientId } },
    );
    return { displayName: data[0]?.display_name ?? '', avatar: safeAvatarUrl(data[0]?.profile_image_url) };
  } catch {
    return { displayName: '', avatar: '' };
  }
};
