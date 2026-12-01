// Идёт ли эфир: Twitch Get Streams с токеном приложения (права зрителя не нужны). Токен живёт в памяти процесса.
// Бот не нужен: статус виден, даже если он выключен. Ключи те же, что у входа (TWITCH_CLIENT_ID/SECRET, TWITCH_USER_ID).
import { toPublicStream, UNKNOWN_STREAM, type PublicStream } from '../../shared/viewerSite';

export const fetchPublicStream = async (): Promise<PublicStream> => {
  const keys = twitchKeys();
  const userId = process.env.TWITCH_USER_ID;
  if (!keys || !userId) return UNKNOWN_STREAM;
  const { clientId, secret } = keys;
  try {
    const token = await getAppToken(clientId, secret);
    const { data } = await $fetch<{ data: unknown[] }>('https://api.twitch.tv/helix/streams', {
      query: { user_id: userId },
      headers: { Authorization: `Bearer ${token}`, 'Client-Id': clientId },
      timeout: 5000,
    });
    return toPublicStream(data[0]);
  } catch {
    forgetAppToken();
    return UNKNOWN_STREAM;
  }
};
