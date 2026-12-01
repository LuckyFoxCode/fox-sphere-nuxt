// Статус эфира для главной. Без входа; одна проверка Twitch на всех посетителей раз в 30 секунд.
import type { PublicStream } from '../../../shared/viewerSite';

export default defineEventHandler(async (event): Promise<PublicStream> => {
  setHeader(event, 'cache-control', 'public, max-age=30');
  return memo('public-stream', 30_000, fetchPublicStream);
});
