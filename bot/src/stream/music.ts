// Движок музыкального плеера (Song Request + дефолтные плейлисты).
// Состояние воспроизведения живёт в памяти бота и рассылается через Socket.io (`music:state`).
// Плейлисты, очередь, премодерация, ЧС и настройки хранятся в SQLite.
import { randomUUID } from 'node:crypto';
import {
  checkVideoFilters,
  computeTrackProgress,
  MUSIC_LIMITS,
  parseMusicSettings,
  parseYouTubePlaylistId,
  parseYouTubeVideoId,
  rejectReasonText,
  type MusicAdminSnapshot,
  type MusicFilterVideo,
  type MusicNowPlaying,
  type MusicOverlayState,
  type MusicQueueEntry,
  type MusicRejectReason,
  type MusicSettings,
  type MusicTrack,
} from '../../../shared/music';
import { prisma } from '../core/db';
import { emitEvent } from '../core/socket';
import {
  fetchYouTubePlaylist,
  fetchYouTubeVideos,
  isYouTubeConfigured,
  searchYouTubeVideos,
  YouTubeError,
} from './youtube';

type SettleFn = (rewardId: string, redemptionId: string, status: 'FULFILLED' | 'CANCELED') => Promise<void>;

type BgResume = {
  playlistId: number;
  playlistTitle: string;
  track: MusicTrack;
  sec: number;
};

let current: MusicNowPlaying | null = null;
let bgResume: BgResume | null = null;
let lastBgVideoId: string | null = null;
let revision = 0;
let watchdog: ReturnType<typeof setTimeout> | null = null;
let cachedSettings: MusicSettings | null = null;
let cachedCounts = { queueCount: 0, pendingCount: 0 };
const recentPlayed = new Map<string, number>(); // videoId -> timestamp ms
let settleRedemption: SettleFn | null = null;

export const configureMusicHooks = (hooks: { settle?: SettleFn }) => {
  settleRedemption = hooks.settle ?? null;
};

const clearWatchdog = () => {
  if (watchdog) {
    clearTimeout(watchdog);
    watchdog = null;
  }
};

const safeSettle = async (rewardId: string | null, redemptionId: string | null, status: 'FULFILLED' | 'CANCELED') => {
  if (!rewardId || !redemptionId || !settleRedemption) return;
  try {
    await settleRedemption(rewardId, redemptionId, status);
  } catch (error) {
    console.error(`[music] не удалось закрыть активацию ${redemptionId} (${status}):`, error);
  }
};

export const getMusicSettings = async (): Promise<MusicSettings> => {
  if (cachedSettings) return cachedSettings;
  const row = await prisma.systemState.findUnique({ where: { id: 1 }, select: { musicSettings: true } });
  cachedSettings = parseMusicSettings(row?.musicSettings);
  return cachedSettings;
};

export const saveMusicSettings = async (patch: Partial<MusicSettings>): Promise<MusicSettings> => {
  const prev = await getMusicSettings();
  const next = parseMusicSettings(JSON.stringify({ ...prev, ...patch }));
  await prisma.systemState.upsert({
    where: { id: 1 },
    create: { id: 1, musicSettings: JSON.stringify(next) },
    update: { musicSettings: JSON.stringify(next) },
  });
  cachedSettings = next;
  await broadcastState();
  return next;
};

const refreshCounts = async () => {
  const [queueCount, pendingCount] = await Promise.all([
    prisma.musicQueueItem.count({ where: { status: 'approved' } }),
    prisma.musicQueueItem.count({ where: { status: 'pending' } }),
  ]);
  cachedCounts = { queueCount, pendingCount };
};

export const getMusicOverlayState = (): MusicOverlayState => {
  const settings = cachedSettings ?? parseMusicSettings(null);
  const volume = current?.source === 'request' ? settings.reqVolume : settings.bgVolume;
  return {
    current,
    volume,
    muted: settings.muted,
    queueCount: cachedCounts.queueCount,
    pendingCount: cachedCounts.pendingCount,
    revision,
  };
};

const scheduleWatchdog = () => {
  clearWatchdog();
  if (!current || !current.isPlaying || current.durationSec <= 0) return;
  const { elapsedSec, durationSec } = computeTrackProgress(current, Date.now());
  const leftMs = Math.max(1000, Math.round((durationSec - elapsedSec) * 1000)) + 10_000;
  const playId = current.playId;
  watchdog = setTimeout(() => {
    void handleTrackEnded(playId);
  }, leftMs);
  watchdog.unref();
};

const broadcastState = async () => {
  await refreshCounts();
  revision++;
  scheduleWatchdog();
  emitEvent('music:state', getMusicOverlayState());
};

const pruneRecent = (cooldownMin: number) => {
  const cutoff = Date.now() - cooldownMin * 60_000;
  for (const [id, at] of recentPlayed) {
    if (at < cutoff) recentPlayed.delete(id);
  }
};

const startTrack = (
  track: MusicTrack,
  meta: {
    source: 'request' | 'playlist';
    requestedBy: string | null;
    playlistTitle: string | null;
    queueItemId: number | null;
    startSec?: number;
  },
) => {
  const startSec = Math.max(0, Math.min(track.durationSec, meta.startSec ?? 0));
  current = {
    ...track,
    playId: randomUUID(),
    source: meta.source,
    requestedBy: meta.requestedBy,
    playlistTitle: meta.playlistTitle,
    queueItemId: meta.queueItemId,
    isPlaying: true,
    startedAt: Date.now() - Math.round(startSec * 1000),
    pausedAtSec: null,
  };
  if (meta.source === 'request') recentPlayed.set(track.videoId, Date.now());
  if (meta.source === 'playlist') lastBgVideoId = track.videoId;
};

const pickNextPlaylistTrack = async (settings: MusicSettings): Promise<{ playlistTitle: string; track: MusicTrack } | null> => {
  if (!settings.activePlaylistId) return null;
  const playlist = await prisma.musicPlaylist.findUnique({
    where: { id: settings.activePlaylistId },
    include: { tracks: { orderBy: { position: 'asc' } } },
  });
  if (!playlist || playlist.tracks.length === 0) return null;

  const tracks = playlist.tracks;
  let chosen = tracks[0]!;
  if (tracks.length > 1) {
    if (settings.shuffle) {
      const pool = tracks.filter((t) => t.videoId !== lastBgVideoId);
      const list = pool.length > 0 ? pool : tracks;
      chosen = list[Math.floor(Math.random() * list.length)]!;
    } else {
      const prevIdx = tracks.findIndex((t) => t.videoId === lastBgVideoId);
      chosen = tracks[(prevIdx + 1) % tracks.length]!;
    }
  }
  return {
    playlistTitle: playlist.title,
    track: {
      videoId: chosen.videoId,
      title: chosen.title,
      channelTitle: chosen.channelTitle,
      channelId: chosen.channelId,
      thumbnail: chosen.thumbnail,
      durationSec: chosen.durationSec,
    },
  };
};

const finishCurrentQueueItem = async () => {
  if (current?.queueItemId) {
    await prisma.musicQueueItem.deleteMany({ where: { id: current.queueItemId } });
  }
};

/** Переключает плеер на следующий трек: сначала одобренная очередь, затем паузированный фон, затем следующий из плейлиста */
export const advanceMusic = async (): Promise<void> => {
  await finishCurrentQueueItem();
  const settings = await getMusicSettings();

  const nextReq = await prisma.musicQueueItem.findFirst({
    where: { status: 'approved' },
    orderBy: { createdAt: 'asc' },
  });

  if (nextReq) {
    await prisma.musicQueueItem.update({ where: { id: nextReq.id }, data: { status: 'playing' } });
    await safeSettle(nextReq.rewardId, nextReq.redemptionId, 'FULFILLED');
    startTrack(
      {
        videoId: nextReq.videoId,
        title: nextReq.title,
        channelTitle: nextReq.channelTitle,
        channelId: nextReq.channelId,
        thumbnail: nextReq.thumbnail,
        durationSec: nextReq.durationSec,
      },
      {
        source: 'request',
        requestedBy: nextReq.requestedBy,
        playlistTitle: null,
        queueItemId: nextReq.id,
      },
    );
    await broadcastState();
    return;
  }

  // Если фон был прерван заказом — продолжаем с сохранённой секунды
  if (bgResume && bgResume.playlistId === settings.activePlaylistId) {
    const resume = bgResume;
    bgResume = null;
    startTrack(resume.track, {
      source: 'playlist',
      requestedBy: null,
      playlistTitle: resume.playlistTitle,
      queueItemId: null,
      startSec: resume.sec,
    });
    await broadcastState();
    return;
  }
  bgResume = null;

  const nextBg = await pickNextPlaylistTrack(settings);
  if (nextBg) {
    startTrack(nextBg.track, {
      source: 'playlist',
      requestedBy: null,
      playlistTitle: nextBg.playlistTitle,
      queueItemId: null,
    });
  } else {
    current = null;
  }
  await broadcastState();
};

export const handleTrackEnded = async (playId: string): Promise<void> => {
  if (!current || current.playId !== playId) return;
  await advanceMusic();
};

export const playMusic = async (): Promise<void> => {
  if (!current) {
    await advanceMusic();
    return;
  }
  if (current.isPlaying) return;
  const resumeSec = current.pausedAtSec ?? 0;
  current = {
    ...current,
    isPlaying: true,
    startedAt: Date.now() - Math.round(resumeSec * 1000),
    pausedAtSec: null,
  };
  await broadcastState();
};

export const pauseMusic = async (): Promise<void> => {
  if (!current || !current.isPlaying) return;
  const { elapsedSec } = computeTrackProgress(current, Date.now());
  current = {
    ...current,
    isPlaying: false,
    pausedAtSec: Math.floor(elapsedSec),
  };
  await broadcastState();
};

export const skipMusic = async (): Promise<{ skippedTitle: string | null }> => {
  const skippedTitle = current?.title ?? null;
  await advanceMusic();
  return { skippedTitle };
};

export const seekMusic = async (sec: number): Promise<void> => {
  if (!current) return;
  const clamped = Math.max(0, Math.min(current.durationSec, Math.floor(sec)));
  current = {
    ...current,
    startedAt: Date.now() - clamped * 1000,
    pausedAtSec: current.isPlaying ? null : clamped,
  };
  await broadcastState();
};

export const playSpecificPlaylistTrack = async (playlistId: number, trackId: number): Promise<void> => {
  const track = await prisma.musicPlaylistTrack.findFirst({
    where: { id: trackId, playlistId },
    include: { playlist: { select: { title: true } } },
  });
  if (!track) throw new YouTubeError('Трек не найден в плейлисте', 404);
  await finishCurrentQueueItem();
  bgResume = null;
  await saveMusicSettings({ activePlaylistId: playlistId });
  startTrack(
    {
      videoId: track.videoId,
      title: track.title,
      channelTitle: track.channelTitle,
      channelId: track.channelId,
      thumbnail: track.thumbnail,
      durationSec: track.durationSec,
    },
    {
      source: 'playlist',
      requestedBy: null,
      playlistTitle: track.playlist.title,
      queueItemId: null,
    },
  );
  await broadcastState();
};

export type SubmitRequestInput = {
  input: string;
  username: string;
  userId?: string | null;
  redemptionId?: string | null;
  rewardId?: string | null;
  bypassModeration?: boolean;
};

export type SubmitRequestResult =
  | { ok: true; item: MusicQueueEntry; autoStarted: boolean }
  | { ok: false; message: string; reason?: MusicRejectReason };

const buildFilterContext = async (settings: MusicSettings, username: string) => {
  pruneRecent(settings.repeatCooldownMin);
  const [blacklist, queued] = await Promise.all([
    prisma.musicBlacklist.findMany({ select: { kind: true, targetId: true } }),
    prisma.musicQueueItem.findMany({ select: { videoId: true, requestedBy: true, status: true } }),
  ]);
  const blacklistedVideoIds = new Set(blacklist.filter((b) => b.kind === 'video').map((b) => b.targetId));
  const blacklistedChannelIds = new Set(blacklist.filter((b) => b.kind === 'channel').map((b) => b.targetId));
  const recentOrQueuedVideoIds = new Set<string>([
    ...recentPlayed.keys(),
    ...queued.map((q) => q.videoId),
    ...(current?.source === 'request' ? [current.videoId] : []),
  ]);
  const lower = username.toLowerCase();
  const userQueuedCount = queued.filter((q) => q.requestedBy.toLowerCase() === lower).length;
  return {
    blacklistedVideoIds,
    blacklistedChannelIds,
    recentOrQueuedVideoIds,
    userQueuedCount,
    totalQueuedCount: queued.length,
  };
};

const toQueueEntry = (row: {
  id: number;
  status: string;
  videoId: string;
  title: string;
  channelTitle: string;
  channelId: string;
  thumbnail: string;
  durationSec: number;
  requestedBy: string;
  requestedById: string | null;
  redemptionId: string | null;
  createdAt: Date;
}): MusicQueueEntry => ({
  id: row.id,
  status: row.status as MusicQueueEntry['status'],
  videoId: row.videoId,
  title: row.title,
  channelTitle: row.channelTitle,
  channelId: row.channelId,
  thumbnail: row.thumbnail,
  durationSec: row.durationSec,
  requestedBy: row.requestedBy,
  requestedById: row.requestedById,
  hasRedemption: Boolean(row.redemptionId),
  createdAt: row.createdAt.toISOString(),
});

/** Принимает заказ (ссылка YouTube / YouTube Music или текстовый поиск), проверяет фильтры и кладёт в очередь/премодерацию */
export const submitMusicRequest = async (req: SubmitRequestInput): Promise<SubmitRequestResult> => {
  const text = req.input.trim();
  if (!text) return { ok: false, message: 'пустой запрос — укажите ссылку на YouTube или название трека' };
  if (!isYouTubeConfigured()) return { ok: false, message: 'YouTube API не настроен' };

  const settings = await getMusicSettings();
  const ctx = await buildFilterContext(settings, req.username);

  let chosen: MusicFilterVideo | null = null;
  let lastReason: MusicRejectReason | undefined;

  const directId = parseYouTubeVideoId(text);
  if (directId) {
    const videos = await fetchYouTubeVideos([directId]);
    const video = videos.get(directId);
    if (!video) return { ok: false, message: 'видео не найдено или недоступно' };
    if (!req.bypassModeration) {
      const check = checkVideoFilters(video, settings, ctx);
      if (!check.ok) return { ok: false, reason: check.reason, message: rejectReasonText(check.reason, settings) };
    }
    chosen = video;
  } else {
    const ids = await searchYouTubeVideos(text, 5);
    if (ids.length === 0) return { ok: false, message: 'ничего не найдено на YouTube по этому запросу' };
    const videos = await fetchYouTubeVideos(ids);
    for (const id of ids) {
      const video = videos.get(id);
      if (!video) continue;
      if (req.bypassModeration) {
        if (!video.isLive && video.embeddable && !video.ageRestricted && !video.blockedInRegion && video.durationSec > 0) {
          chosen = video;
          break;
        }
        continue;
      }
      const check = checkVideoFilters(video, settings, ctx);
      if (check.ok) {
        chosen = video;
        break;
      }
      lastReason ??= check.reason;
    }
    if (!chosen) {
      return {
        ok: false,
        reason: lastReason,
        message: lastReason ? rejectReasonText(lastReason, settings) : 'подходящий трек не найден',
      };
    }
  }

  const created = await prisma.musicQueueItem.create({
    data: {
      status: req.bypassModeration ? 'approved' : 'pending',
      videoId: chosen.videoId,
      title: chosen.title,
      channelTitle: chosen.channelTitle,
      channelId: chosen.channelId,
      thumbnail: chosen.thumbnail,
      durationSec: chosen.durationSec,
      requestedBy: req.username,
      requestedById: req.userId ?? null,
      redemptionId: req.redemptionId ?? null,
      rewardId: req.rewardId ?? null,
    },
  });

  let autoStarted = false;
  if (req.bypassModeration && (!current || current.source === 'playlist')) {
    await interruptPlaylistForRequest();
    autoStarted = true;
  } else {
    await broadcastState();
  }

  return { ok: true, item: toQueueEntry(created), autoStarted };
};

const interruptPlaylistForRequest = async () => {
  const settings = await getMusicSettings();
  if (current && current.source === 'playlist' && settings.activePlaylistId && current.playlistTitle) {
    const { elapsedSec } = computeTrackProgress(current, Date.now());
    bgResume = {
      playlistId: settings.activePlaylistId,
      playlistTitle: current.playlistTitle,
      track: {
        videoId: current.videoId,
        title: current.title,
        channelTitle: current.channelTitle,
        channelId: current.channelId,
        thumbnail: current.thumbnail,
        durationSec: current.durationSec,
      },
      sec: Math.floor(elapsedSec),
    };
  }
  await advanceMusic();
};

export const approveMusicRequest = async (id: number): Promise<void> => {
  const item = await prisma.musicQueueItem.findUnique({ where: { id } });
  if (!item || item.status !== 'pending') return;
  await prisma.musicQueueItem.update({ where: { id }, data: { status: 'approved' } });
  // Если играет фон или тишина — сразу запускаем одобренный заказ, сохранив позицию фона
  if (!current || current.source === 'playlist') {
    await interruptPlaylistForRequest();
  } else {
    await broadcastState();
  }
};

export const rejectMusicRequest = async (id: number, blacklistKind?: 'video' | 'channel'): Promise<void> => {
  const item = await prisma.musicQueueItem.findUnique({ where: { id } });
  if (!item) return;

  if (blacklistKind === 'video') {
    await prisma.musicBlacklist.upsert({
      where: { kind_targetId: { kind: 'video', targetId: item.videoId } },
      create: { kind: 'video', targetId: item.videoId, label: item.title },
      update: { label: item.title },
    });
  } else if (blacklistKind === 'channel' && item.channelId) {
    await prisma.musicBlacklist.upsert({
      where: { kind_targetId: { kind: 'channel', targetId: item.channelId } },
      create: { kind: 'channel', targetId: item.channelId, label: item.channelTitle },
      update: { label: item.channelTitle },
    });
  }

  await prisma.musicQueueItem.delete({ where: { id } });
  await safeSettle(item.rewardId, item.redemptionId, 'CANCELED');

  if (current?.queueItemId === id) {
    await advanceMusic();
  } else {
    await broadcastState();
  }
};

export const clearMusicQueue = async (refund: boolean): Promise<number> => {
  const items = await prisma.musicQueueItem.findMany({
    where: { status: { in: ['pending', 'approved'] } },
  });
  await prisma.musicQueueItem.deleteMany({
    where: { status: { in: ['pending', 'approved'] } },
  });
  if (refund) {
    for (const item of items) {
      await safeSettle(item.rewardId, item.redemptionId, 'CANCELED');
    }
  }
  await broadcastState();
  return items.length;
};

export const importYouTubePlaylist = async (
  input: string,
): Promise<{ playlistId: number; title: string; importedCount: number; skippedCount: number }> => {
  const youtubeId = parseYouTubePlaylistId(input);
  if (!youtubeId) {
    throw new YouTubeError('Укажите ссылку на плейлист YouTube / YouTube Music (с параметром list=...)', 400);
  }
  const { title, tracks, skippedCount } = await fetchYouTubePlaylist(youtubeId);
  if (tracks.length === 0) {
    throw new YouTubeError('В плейлисте нет доступных для встраивания треков', 400);
  }

  const playlist = await prisma.musicPlaylist.upsert({
    where: { youtubeId },
    create: { title, youtubeId },
    update: { title },
  });

  await prisma.$transaction([
    prisma.musicPlaylistTrack.deleteMany({ where: { playlistId: playlist.id } }),
    prisma.musicPlaylistTrack.createMany({
      data: tracks.map((track, position) => ({
        playlistId: playlist.id,
        videoId: track.videoId,
        title: track.title,
        channelTitle: track.channelTitle,
        channelId: track.channelId,
        thumbnail: track.thumbnail,
        durationSec: track.durationSec,
        position,
      })),
    }),
  ]);

  const settings = await getMusicSettings();
  if (!settings.activePlaylistId) {
    await saveMusicSettings({ activePlaylistId: playlist.id });
  } else {
    await broadcastState();
  }

  return { playlistId: playlist.id, title, importedCount: tracks.length, skippedCount };
};

export const syncYouTubePlaylist = async (playlistId: number) => {
  const existing = await prisma.musicPlaylist.findUnique({ where: { id: playlistId } });
  if (!existing?.youtubeId) throw new YouTubeError('У этого плейлиста нет ссылки на YouTube', 400);
  return importYouTubePlaylist(existing.youtubeId);
};

export const deleteMusicPlaylist = async (playlistId: number): Promise<void> => {
  await prisma.musicPlaylist.deleteMany({ where: { id: playlistId } });
  const settings = await getMusicSettings();
  if (settings.activePlaylistId === playlistId) {
    const next = await prisma.musicPlaylist.findFirst({ orderBy: { id: 'asc' }, select: { id: true } });
    await saveMusicSettings({ activePlaylistId: next?.id ?? null });
  }
};

export const addTrackToPlaylist = async (playlistId: number, input: string): Promise<void> => {
  const playlist = await prisma.musicPlaylist.findUnique({ where: { id: playlistId } });
  if (!playlist) throw new YouTubeError('Плейлист не найден', 404);
  const directId = parseYouTubeVideoId(input);
  const videoId = directId ?? (await searchYouTubeVideos(input, 1))[0] ?? null;
  if (!videoId) throw new YouTubeError('Видео не найдено на YouTube', 404);
  const videos = await fetchYouTubeVideos([videoId]);
  const video = videos.get(videoId);
  if (!video || !video.embeddable || video.isLive || video.durationSec <= 0) {
    throw new YouTubeError('Этот трек недоступен для встроенного плеера', 400);
  }
  const count = await prisma.musicPlaylistTrack.count({ where: { playlistId } });
  if (count >= MUSIC_LIMITS.maxPlaylistTracks) {
    throw new YouTubeError(`Лимит треков в плейлисте (${MUSIC_LIMITS.maxPlaylistTracks})`, 400);
  }
  await prisma.musicPlaylistTrack.upsert({
    where: { playlistId_videoId: { playlistId, videoId: video.videoId } },
    create: {
      playlistId,
      videoId: video.videoId,
      title: video.title,
      channelTitle: video.channelTitle,
      channelId: video.channelId,
      thumbnail: video.thumbnail,
      durationSec: video.durationSec,
      position: count,
    },
    update: {
      title: video.title,
      channelTitle: video.channelTitle,
      thumbnail: video.thumbnail,
      durationSec: video.durationSec,
    },
  });
};

export const removeTrackFromPlaylist = async (trackId: number): Promise<void> => {
  await prisma.musicPlaylistTrack.deleteMany({ where: { id: trackId } });
};

export const removeBlacklistEntry = async (id: number): Promise<void> => {
  await prisma.musicBlacklist.deleteMany({ where: { id } });
};

export const getMusicAdminSnapshot = async (): Promise<MusicAdminSnapshot> => {
  const [settings, queueItems, playlists, blacklist] = await Promise.all([
    getMusicSettings(),
    prisma.musicQueueItem.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.musicPlaylist.findMany({
      orderBy: { id: 'asc' },
      include: { tracks: { orderBy: { position: 'asc' } } },
    }),
    prisma.musicBlacklist.findMany({ orderBy: { createdAt: 'desc' } }),
  ]);

  const pending = queueItems.filter((item) => item.status === 'pending').map(toQueueEntry);
  const queue = queueItems.filter((item) => item.status === 'approved').map(toQueueEntry);
  cachedCounts = { queueCount: queue.length, pendingCount: pending.length };

  return {
    youtubeConfigured: isYouTubeConfigured(),
    state: getMusicOverlayState(),
    settings,
    pending,
    queue,
    playlists: playlists.map((p) => ({
      id: p.id,
      title: p.title,
      youtubeId: p.youtubeId,
      trackCount: p.tracks.length,
      tracks: p.tracks.map((t) => ({
        id: t.id,
        videoId: t.videoId,
        title: t.title,
        channelTitle: t.channelTitle,
        channelId: t.channelId,
        thumbnail: t.thumbnail,
        durationSec: t.durationSec,
        position: t.position,
      })),
    })),
    blacklist: blacklist.map((b) => ({
      id: b.id,
      kind: b.kind as 'video' | 'channel',
      targetId: b.targetId,
      label: b.label,
      createdAt: b.createdAt.toISOString(),
    })),
  };
};

/** Сбрасывает «зависшие» playing-записи после перезапуска процесса бота */
export const initMusicOnBoot = async (): Promise<void> => {
  await prisma.musicQueueItem.updateMany({ where: { status: 'playing' }, data: { status: 'approved' } });
  await getMusicSettings();
  await refreshCounts();
};
