// Клиент YouTube Data API v3 (без внешних зависимостей — встроенный fetch Node 22).
// Используется ботом для проверки заказов зрителей, поиска по названию и импорта плейлистов.
import {
  MUSIC_LIMITS,
  MUSIC_REGION,
  parseIsoDurationSec,
  type MusicFilterVideo,
  type MusicTrack,
} from '../../../shared/music';

const API_BASE = 'https://www.googleapis.com/youtube/v3';

export class YouTubeError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
  }
}

export const getYouTubeApiKey = (): string => (process.env.YOUTUBE_API_KEY ?? '').trim();

export const isYouTubeConfigured = (): boolean => getYouTubeApiKey().length > 0;

const ytGet = async <T>(path: string, params: Record<string, string>): Promise<T> => {
  const key = getYouTubeApiKey();
  if (!key) throw new YouTubeError('YOUTUBE_API_KEY не задан в .env', 503);

  const url = new URL(`${API_BASE}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('key', key);

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) {
    let reason = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: { message?: string; errors?: { reason?: string }[] } };
      const apiReason = body.error?.errors?.[0]?.reason;
      if (apiReason === 'quotaExceeded') throw new YouTubeError('Дневная квота YouTube API исчерпана', 429);
      if (apiReason === 'keyInvalid') throw new YouTubeError('Неверный YOUTUBE_API_KEY', 502);
      if (body.error?.message) reason = body.error.message;
    } catch (error) {
      if (error instanceof YouTubeError) throw error;
    }
    throw new YouTubeError(`YouTube API: ${reason}`, res.status === 404 ? 404 : 502);
  }
  return (await res.json()) as T;
};

type YtThumbnailSet = {
  maxres?: { url: string };
  standard?: { url: string };
  high?: { url: string };
  medium?: { url: string };
  default?: { url: string };
};

type YtVideoItem = {
  id: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    channelId?: string;
    liveBroadcastContent?: string;
    thumbnails?: YtThumbnailSet;
  };
  contentDetails?: {
    duration?: string;
    contentRating?: { ytRating?: string };
    regionRestriction?: { allowed?: string[]; blocked?: string[] };
  };
  status?: {
    embeddable?: boolean;
    privacyStatus?: string;
  };
  statistics?: {
    viewCount?: string;
  };
};

const pickThumbnail = (thumbs: YtThumbnailSet | undefined, videoId: string): string =>
  thumbs?.medium?.url ??
  thumbs?.high?.url ??
  thumbs?.default?.url ??
  `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;

const isBlockedInRegion = (restriction: { allowed?: string[]; blocked?: string[] } | undefined): boolean => {
  if (!restriction) return false;
  if (restriction.blocked?.includes(MUSIC_REGION)) return true;
  if (restriction.allowed && restriction.allowed.length > 0 && !restriction.allowed.includes(MUSIC_REGION)) return true;
  return false;
};

const toFilterVideo = (item: YtVideoItem): MusicFilterVideo | null => {
  if (!item.id || !item.snippet?.title) return null;
  if (item.status?.privacyStatus === 'private') return null;
  return {
    videoId: item.id,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle ?? 'YouTube',
    channelId: item.snippet.channelId ?? '',
    thumbnail: pickThumbnail(item.snippet.thumbnails, item.id),
    durationSec: parseIsoDurationSec(item.contentDetails?.duration ?? ''),
    viewCount: Number(item.statistics?.viewCount ?? 0) || 0,
    embeddable: item.status?.embeddable !== false,
    ageRestricted: item.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted',
    isLive: item.snippet.liveBroadcastContent !== undefined && item.snippet.liveBroadcastContent !== 'none',
    blockedInRegion: isBlockedInRegion(item.contentDetails?.regionRestriction),
  };
};

/** Загружает полные метаданные списка видео (1 ед. квоты на каждые 50 видео) */
export const fetchYouTubeVideos = async (videoIds: readonly string[]): Promise<Map<string, MusicFilterVideo>> => {
  const unique = [...new Set(videoIds.filter(Boolean))];
  const map = new Map<string, MusicFilterVideo>();
  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50);
    const data = await ytGet<{ items?: YtVideoItem[] }>('videos', {
      part: 'snippet,contentDetails,status,statistics',
      id: batch.join(','),
    });
    for (const item of data.items ?? []) {
      const video = toFilterVideo(item);
      if (video) map.set(video.videoId, video);
    }
  }
  return map;
};

/** Ищет видео по текстовому запросу («Исполнитель — Название»), 100 ед. квоты */
export const searchYouTubeVideos = async (query: string, maxResults = 5): Promise<string[]> => {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const data = await ytGet<{ items?: { id?: { videoId?: string } }[] }>('search', {
    part: 'id',
    type: 'video',
    videoEmbeddable: 'true',
    regionCode: MUSIC_REGION,
    maxResults: String(Math.min(10, Math.max(1, maxResults))),
    q: trimmed,
  });
  return (data.items ?? []).map((item) => item.id?.videoId ?? '').filter(Boolean);
};

/** Загружает название и доступные треки YouTube / YouTube Music плейлиста */
export const fetchYouTubePlaylist = async (
  playlistId: string,
): Promise<{ title: string; tracks: MusicTrack[]; skippedCount: number }> => {
  const meta = await ytGet<{ items?: { snippet?: { title?: string } }[] }>('playlists', {
    part: 'snippet',
    id: playlistId,
  });
  const playlistTitle = meta.items?.[0]?.snippet?.title;
  if (!playlistTitle) {
    throw new YouTubeError('Плейлист не найден или он приватный (поставьте «Доступ по ссылке» или «Открытый»)', 404);
  }

  const rawIds: string[] = [];
  let pageToken = '';
  while (rawIds.length < MUSIC_LIMITS.maxPlaylistTracks) {
    const params: Record<string, string> = {
      part: 'contentDetails',
      playlistId,
      maxResults: '50',
    };
    if (pageToken) params.pageToken = pageToken;
    const page = await ytGet<{
      nextPageToken?: string;
      items?: { contentDetails?: { videoId?: string } }[];
    }>('playlistItems', params);

    for (const item of page.items ?? []) {
      const id = item.contentDetails?.videoId;
      if (id && !rawIds.includes(id)) rawIds.push(id);
      if (rawIds.length >= MUSIC_LIMITS.maxPlaylistTracks) break;
    }
    if (!page.nextPageToken) break;
    pageToken = page.nextPageToken;
  }

  const videos = await fetchYouTubeVideos(rawIds);
  const tracks: MusicTrack[] = [];
  let skippedCount = 0;

  for (const id of rawIds) {
    const video = videos.get(id);
    if (!video || video.isLive || !video.embeddable || video.ageRestricted || video.blockedInRegion || video.durationSec <= 0) {
      skippedCount++;
      continue;
    }
    tracks.push({
      videoId: video.videoId,
      title: video.title,
      channelTitle: video.channelTitle,
      channelId: video.channelId,
      thumbnail: video.thumbnail,
      durationSec: video.durationSec,
    });
  }

  return { title: playlistTitle, tracks, skippedCount };
};
