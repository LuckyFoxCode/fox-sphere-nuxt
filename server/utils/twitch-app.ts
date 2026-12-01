// Токен приложения Twitch (client_credentials): права зрителя не нужны, живёт в памяти процесса.
// Нужен для Get Streams (эфир) и Get Users (аватарки зрителей). Ключи те же, что у входа: TWITCH_CLIENT_ID/SECRET.
import { safeAvatarUrl } from '../../shared/viewerSite';

let appToken: { value: string; until: number } | null = null;

export const twitchKeys = (): { clientId: string; secret: string } | null => {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const secret = process.env.TWITCH_CLIENT_SECRET;
  return clientId && secret ? { clientId, secret } : null;
};

export const getAppToken = async (clientId: string, secret: string): Promise<string> => {
  if (appToken && appToken.until > Date.now()) return appToken.value;
  const res = await $fetch<{ access_token: string; expires_in: number }>('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: clientId, client_secret: secret, grant_type: 'client_credentials' }),
    timeout: 5000,
  });
  appToken = { value: res.access_token, until: Date.now() + Math.max(res.expires_in - 300, 60) * 1000 };
  return res.access_token;
};

export const forgetAppToken = (): void => {
  appToken = null;
};

// Аватарки Twitch меняются редко: держим в памяти 6 часов, неудачу (нет ключей, Twitch не ответил, аватарки нет) 30 минут
const AVATAR_TTL_MS = 6 * 60 * 60 * 1000;
const AVATAR_MISS_TTL_MS = 30 * 60 * 1000;
const MAX_CACHED = 2000;
const avatars = new Map<string, { url: string; until: number }>();

export const avatarFor = async (twitchId: string): Promise<string> => {
  const hit = avatars.get(twitchId);
  if (hit && hit.until > Date.now()) return hit.url;
  const keys = twitchKeys();
  let url = '';
  if (keys) {
    try {
      const token = await getAppToken(keys.clientId, keys.secret);
      const { data } = await $fetch<{ data: { profile_image_url?: string }[] }>('https://api.twitch.tv/helix/users', {
        query: { id: twitchId },
        headers: { Authorization: `Bearer ${token}`, 'Client-Id': keys.clientId },
        timeout: 5000,
      });
      url = safeAvatarUrl(data[0]?.profile_image_url);
    } catch {
      forgetAppToken();
    }
  }
  if (avatars.size >= MAX_CACHED) avatars.clear();
  avatars.set(twitchId, { url, until: Date.now() + (url ? AVATAR_TTL_MS : AVATAR_MISS_TTL_MS) });
  return url;
};
