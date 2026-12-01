// Идёт ли эфир: Twitch Get Streams с токеном приложения (права зрителя не нужны). Токен живёт в памяти процесса.
// Бот не нужен: статус виден, даже если он выключен. Ключи те же, что у входа (TWITCH_CLIENT_ID/SECRET, TWITCH_USER_ID).
import { toPublicStream, UNKNOWN_STREAM, type PublicStream } from '../../shared/viewerSite';

let appToken: { value: string; until: number } | null = null;

const getAppToken = async (clientId: string, secret: string): Promise<string> => {
  if (appToken && appToken.until > Date.now()) return appToken.value;
  const res = await $fetch<{ access_token: string; expires_in: number }>('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: clientId, client_secret: secret, grant_type: 'client_credentials' }),
    timeout: 5000,
  });
  appToken = { value: res.access_token, until: Date.now() + Math.max(res.expires_in - 300, 60) * 1000 };
  return res.access_token;
};

export const fetchPublicStream = async (): Promise<PublicStream> => {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const secret = process.env.TWITCH_CLIENT_SECRET;
  const userId = process.env.TWITCH_USER_ID;
  if (!clientId || !secret || !userId) return UNKNOWN_STREAM;
  try {
    const token = await getAppToken(clientId, secret);
    const { data } = await $fetch<{ data: unknown[] }>('https://api.twitch.tv/helix/streams', {
      query: { user_id: userId },
      headers: { Authorization: `Bearer ${token}`, 'Client-Id': clientId },
      timeout: 5000,
    });
    return toPublicStream(data[0]);
  } catch {
    appToken = null;
    return UNKNOWN_STREAM;
  }
};
