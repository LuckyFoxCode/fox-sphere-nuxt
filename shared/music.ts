// Общие типы, константы и чистые функции для музыкального плеера (Song Request + фоновые плейлисты).
// Используется и ботом (YouTube API, очередь, фильтры, награда), и Nuxt (админка, оверлей).

export const MUSIC_REGION = 'UA';

export const MUSIC_DEFAULTS = {
  activePlaylistId: null as number | null,
  shuffle: true,
  bgVolume: 25,
  reqVolume: 50,
  muted: false,
  maxDurationSec: 360, // 6 минут
  minViews: 1000,
  maxPerUser: 2,
  repeatCooldownMin: 30,
  rewardId: null as string | null,
  rewardTitle: 'Song Request',
  rewardCost: 500,
  rewardPaused: false,
} as const;

export const MUSIC_LIMITS = {
  minDurationSec: 30,
  maxDurationSec: 900, // 15 минут
  minViews: 0,
  maxViews: 10_000_000,
  minPerUser: 1,
  maxPerUser: 10,
  minCooldownMin: 0,
  maxCooldownMin: 240,
  minRewardCost: 1,
  maxRewardCost: 1_000_000,
  maxQueueSize: 50,
  maxPlaylistTracks: 300,
} as const;

export type MusicSettings = {
  activePlaylistId: number | null;
  shuffle: boolean;
  bgVolume: number;
  reqVolume: number;
  muted: boolean;
  maxDurationSec: number;
  minViews: number;
  maxPerUser: number;
  repeatCooldownMin: number;
  rewardId: string | null;
  rewardTitle: string;
  rewardCost: number;
  rewardPaused: boolean;
};

export type MusicSource = 'request' | 'playlist';

export type MusicTrack = {
  videoId: string;
  title: string;
  channelTitle: string;
  channelId: string;
  thumbnail: string;
  durationSec: number;
};

export type MusicNowPlaying = MusicTrack & {
  /** Уникальный ID текущего запуска (для идемпотентного ended и защиты от дублей) */
  playId: string;
  source: MusicSource;
  /** Ник зрителя для заказа или название плейлиста для фона */
  requestedBy: string | null;
  playlistTitle: string | null;
  queueItemId: number | null;
  isPlaying: boolean;
  /** Время старта в мс (UTC), когда трек бы начался с 0-й секунды: elapsed = (now - startedAt) / 1000 */
  startedAt: number;
  /** Если трек на паузе — зафиксированная позиция в секундах */
  pausedAtSec: number | null;
};

export type MusicOverlayState = {
  current: MusicNowPlaying | null;
  volume: number;
  muted: boolean;
  queueCount: number;
  pendingCount: number;
  revision: number;
};

export type MusicQueueEntry = MusicTrack & {
  id: number;
  status: 'pending' | 'approved' | 'playing';
  requestedBy: string;
  requestedById: string | null;
  hasRedemption: boolean;
  createdAt: string;
};

export type MusicPlaylistTrackEntry = MusicTrack & {
  id: number;
  position: number;
};

export type MusicPlaylistSummary = {
  id: number;
  title: string;
  youtubeId: string | null;
  trackCount: number;
  tracks: MusicPlaylistTrackEntry[];
};

export type MusicBlacklistEntry = {
  id: number;
  kind: 'video' | 'channel';
  targetId: string;
  label: string;
  createdAt: string;
};

export type MusicAdminSnapshot = {
  youtubeConfigured: boolean;
  state: MusicOverlayState;
  settings: MusicSettings;
  pending: MusicQueueEntry[];
  queue: MusicQueueEntry[];
  playlists: MusicPlaylistSummary[];
  blacklist: MusicBlacklistEntry[];
};

export type MusicFilterVideo = MusicTrack & {
  viewCount: number;
  embeddable: boolean;
  ageRestricted: boolean;
  isLive: boolean;
  blockedInRegion: boolean;
};

export type MusicRejectReason =
  | 'live'
  | 'not_embeddable'
  | 'age_restricted'
  | 'region_blocked'
  | 'too_long'
  | 'no_duration'
  | 'too_few_views'
  | 'blacklisted_video'
  | 'blacklisted_channel'
  | 'duplicate'
  | 'user_limit'
  | 'queue_full';

export type MusicFilterResult = { ok: true } | { ok: false; reason: MusicRejectReason };

export type MusicFilterContext = {
  blacklistedVideoIds: ReadonlySet<string>;
  blacklistedChannelIds: ReadonlySet<string>;
  recentOrQueuedVideoIds: ReadonlySet<string>;
  userQueuedCount: number;
  totalQueuedCount: number;
};

const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
};

export const defaultMusicSettings = (): MusicSettings => ({ ...MUSIC_DEFAULTS });

export const parseMusicSettings = (raw: string | null | undefined): MusicSettings => {
  const base = defaultMusicSettings();
  if (!raw) return base;
  try {
    const data = JSON.parse(raw) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return base;
    return {
      activePlaylistId:
        typeof data.activePlaylistId === 'number' && Number.isInteger(data.activePlaylistId) && data.activePlaylistId > 0
          ? data.activePlaylistId
          : null,
      shuffle: typeof data.shuffle === 'boolean' ? data.shuffle : base.shuffle,
      bgVolume: clampInt(data.bgVolume, 0, 100, base.bgVolume),
      reqVolume: clampInt(data.reqVolume, 0, 100, base.reqVolume),
      muted: typeof data.muted === 'boolean' ? data.muted : base.muted,
      maxDurationSec: clampInt(
        data.maxDurationSec,
        MUSIC_LIMITS.minDurationSec,
        MUSIC_LIMITS.maxDurationSec,
        base.maxDurationSec,
      ),
      minViews: clampInt(data.minViews, MUSIC_LIMITS.minViews, MUSIC_LIMITS.maxViews, base.minViews),
      maxPerUser: clampInt(data.maxPerUser, MUSIC_LIMITS.minPerUser, MUSIC_LIMITS.maxPerUser, base.maxPerUser),
      repeatCooldownMin: clampInt(
        data.repeatCooldownMin,
        MUSIC_LIMITS.minCooldownMin,
        MUSIC_LIMITS.maxCooldownMin,
        base.repeatCooldownMin,
      ),
      rewardId: typeof data.rewardId === 'string' && data.rewardId.length > 0 ? data.rewardId : null,
      rewardTitle:
        typeof data.rewardTitle === 'string' && data.rewardTitle.trim().length > 0
          ? data.rewardTitle.trim().slice(0, 45)
          : base.rewardTitle,
      rewardCost: clampInt(data.rewardCost, MUSIC_LIMITS.minRewardCost, MUSIC_LIMITS.maxRewardCost, base.rewardCost),
      rewardPaused: typeof data.rewardPaused === 'boolean' ? data.rewardPaused : base.rewardPaused,
    };
  } catch {
    return base;
  }
};

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_PLAYLIST_RE = /^[A-Za-z0-9_-]{10,128}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

const extractFirstUrl = (input: string): URL | null => {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = /https?:\/\/[^\s<>]+/i.exec(trimmed);
  const candidate = match ? match[0] : /^(?:www\.|m\.|music\.)?(?:youtube\.com|youtu\.be)\//i.test(trimmed) ? `https://${trimmed}` : null;
  if (!candidate) return null;
  try {
    return new URL(candidate);
  } catch {
    return null;
  }
};

/** Извлекает YouTube videoId из ссылки youtube.com, music.youtube.com, youtu.be, shorts или embed */
export const parseYouTubeVideoId = (input: string): string | null => {
  const url = extractFirstUrl(input);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return YOUTUBE_ID_RE.test(id) ? id : null;
  }

  const v = url.searchParams.get('v');
  if (v && YOUTUBE_ID_RE.test(v)) return v;

  const segments = url.pathname.split('/').filter(Boolean);
  if ((segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live') && segments[1]) {
    return YOUTUBE_ID_RE.test(segments[1]) ? segments[1] : null;
  }

  return null;
};

/** Извлекает YouTube playlistId из ссылки youtube.com / music.youtube.com или голого ID (PL..., OLAK...) */
export const parseYouTubePlaylistId = (input: string): string | null => {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const url = extractFirstUrl(trimmed);
  if (url) {
    const host = url.hostname.toLowerCase();
    if (!YOUTUBE_HOSTS.has(host)) return null;
    const list = url.searchParams.get('list');
    return list && YOUTUBE_PLAYLIST_RE.test(list) ? list : null;
  }
  if (/^(?:PL|OLAK|UU|LL|FL)[A-Za-z0-9_-]{8,124}$/.test(trimmed)) return trimmed;
  return null;
};

/** Парсит ISO 8601 длительность YouTube API (`PT3M42S`, `PT1H2M5S`, `PT45S`) в секунды */
export const parseIsoDurationSec = (iso: string): number => {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso.trim());
  if (!match) return 0;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);
  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
};

/** Форматирует секунды в `m:ss` или `h:mm:ss` */
export const formatTrackTime = (totalSec: number): string => {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`;
  return `${minutes}:${ss}`;
};

/** Проверяет видео по всем автоматическим фильтрам до попадания в очередь/премодерацию */
export const checkVideoFilters = (
  video: MusicFilterVideo,
  settings: MusicSettings,
  context: MusicFilterContext,
): MusicFilterResult => {
  if (context.totalQueuedCount >= MUSIC_LIMITS.maxQueueSize) return { ok: false, reason: 'queue_full' };
  if (context.userQueuedCount >= settings.maxPerUser) return { ok: false, reason: 'user_limit' };
  if (video.isLive) return { ok: false, reason: 'live' };
  if (!video.embeddable) return { ok: false, reason: 'not_embeddable' };
  if (video.ageRestricted) return { ok: false, reason: 'age_restricted' };
  if (video.blockedInRegion) return { ok: false, reason: 'region_blocked' };
  if (video.durationSec <= 0) return { ok: false, reason: 'no_duration' };
  if (video.durationSec > settings.maxDurationSec) return { ok: false, reason: 'too_long' };
  if (video.viewCount < settings.minViews) return { ok: false, reason: 'too_few_views' };
  if (context.blacklistedVideoIds.has(video.videoId)) return { ok: false, reason: 'blacklisted_video' };
  if (context.blacklistedChannelIds.has(video.channelId)) return { ok: false, reason: 'blacklisted_channel' };
  if (context.recentOrQueuedVideoIds.has(video.videoId)) return { ok: false, reason: 'duplicate' };
  return { ok: true };
};

/** Считает текущую позицию (сек) и долю прогресса (0..1) трека на момент `nowMs` */
export const computeTrackProgress = (
  track: Pick<MusicNowPlaying, 'durationSec' | 'isPlaying' | 'startedAt' | 'pausedAtSec'>,
  nowMs: number,
): { elapsedSec: number; durationSec: number; ratio: number } => {
  const durationSec = Math.max(0, track.durationSec);
  const rawElapsed =
    !track.isPlaying && track.pausedAtSec !== null
      ? track.pausedAtSec
      : Math.max(0, (nowMs - track.startedAt) / 1000);
  const elapsedSec = durationSec > 0 ? Math.min(durationSec, Math.max(0, rawElapsed)) : Math.max(0, rawElapsed);
  const ratio = durationSec > 0 ? Math.min(1, Math.max(0, elapsedSec / durationSec)) : 0;
  return { elapsedSec, durationSec, ratio };
};

/** Понятные причины отказа для ответа в чат (по-русски и по-английски) */
export const rejectReasonText = (reason: MusicRejectReason, settings: MusicSettings): string => {
  switch (reason) {
    case 'live':
      return 'прямые эфиры заказывать нельзя';
    case 'not_embeddable':
      return 'автор запретил встраивание этого трека';
    case 'age_restricted':
      return 'видео с возрастным ограничением 18+';
    case 'region_blocked':
      return `трек недоступен в регионе ${MUSIC_REGION}`;
    case 'no_duration':
      return 'не удалось определить длительность трека';
    case 'too_long':
      return `трек длиннее лимита (${formatTrackTime(settings.maxDurationSec)})`;
    case 'too_few_views':
      return `меньше ${settings.minViews} просмотров`;
    case 'blacklisted_video':
    case 'blacklisted_channel':
      return 'трек или канал в чёрном списке';
    case 'duplicate':
      return 'этот трек уже в очереди или недавно играл';
    case 'user_limit':
      return `лимит заказов в очереди (${settings.maxPerUser})`;
    case 'queue_full':
      return 'очередь заказов заполнена';
  }
};
