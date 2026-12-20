import { describe, expect, it } from 'vitest';
import {
  checkVideoFilters,
  computeTrackProgress,
  defaultMusicSettings,
  formatTrackTime,
  MUSIC_DEFAULTS,
  MUSIC_LIMITS,
  parseIsoDurationSec,
  parseMusicSettings,
  parseYouTubePlaylistId,
  parseYouTubeVideoId,
  rejectReasonText,
  type MusicFilterContext,
  type MusicFilterVideo,
  type MusicRejectReason,
} from '../shared/music';

const sampleVideo = (over: Partial<MusicFilterVideo> = {}): MusicFilterVideo => ({
  videoId: 'dQw4w9WgXcQ',
  title: 'Test Track',
  channelTitle: 'Test Channel',
  channelId: 'UC1234567890',
  thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
  durationSec: 212,
  viewCount: 50_000,
  embeddable: true,
  ageRestricted: false,
  isLive: false,
  blockedInRegion: false,
  ...over,
});

const emptyCtx = (over: Partial<MusicFilterContext> = {}): MusicFilterContext => ({
  blacklistedVideoIds: new Set(),
  blacklistedChannelIds: new Set(),
  recentOrQueuedVideoIds: new Set(),
  userQueuedCount: 0,
  totalQueuedCount: 0,
  ...over,
});

describe('parseYouTubeVideoId', () => {
  it('извлекает ID из разных форматов YouTube и YouTube Music', () => {
    expect(parseYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=42')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('https://m.youtube.com/live/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeVideoId('поставь https://youtu.be/dQw4w9WgXcQ плиз')).toBe('dQw4w9WgXcQ');
  });

  it('возвращает null для невалидных ссылок и простого текста', () => {
    expect(parseYouTubeVideoId('')).toBeNull();
    expect(parseYouTubeVideoId('Daft Punk Instant Crush')).toBeNull();
    expect(parseYouTubeVideoId('https://open.spotify.com/track/123')).toBeNull();
    expect(parseYouTubeVideoId('https://youtube.com/watch?v=short')).toBeNull();
    expect(parseYouTubeVideoId('https://youtube.com/channel/UC123')).toBeNull();
    expect(parseYouTubeVideoId('https://youtu.be/bad')).toBeNull();
    expect(parseYouTubeVideoId('https://[::1')).toBeNull();
  });
});

describe('parseYouTubePlaylistId', () => {
  it('извлекает ID плейлиста из ссылок и голых ID', () => {
    expect(parseYouTubePlaylistId('https://music.youtube.com/playlist?list=PL1234567890abcdef')).toBe('PL1234567890abcdef');
    expect(parseYouTubePlaylistId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=OLAK5uy_1234567890')).toBe(
      'OLAK5uy_1234567890',
    );
    expect(parseYouTubePlaylistId('PL1234567890abcdef')).toBe('PL1234567890abcdef');
  });

  it('возвращает null для мусора и чужих доменов', () => {
    expect(parseYouTubePlaylistId('')).toBeNull();
    expect(parseYouTubePlaylistId('https://spotify.com/playlist?list=PL1234567890')).toBeNull();
    expect(parseYouTubePlaylistId('https://youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parseYouTubePlaylistId('random text')).toBeNull();
  });
});

describe('parseIsoDurationSec и formatTrackTime', () => {
  it('парсит ISO 8601 длительности', () => {
    expect(parseIsoDurationSec('PT3M42S')).toBe(222);
    expect(parseIsoDurationSec('PT1H2M5S')).toBe(3725);
    expect(parseIsoDurationSec('PT45S')).toBe(45);
    expect(parseIsoDurationSec('P1DT1M')).toBe(86460);
    expect(parseIsoDurationSec('invalid')).toBe(0);
  });

  it('форматирует секунды в m:ss и h:mm:ss', () => {
    expect(formatTrackTime(0)).toBe('0:00');
    expect(formatTrackTime(65)).toBe('1:05');
    expect(formatTrackTime(222)).toBe('3:42');
    expect(formatTrackTime(3661)).toBe('1:01:01');
    expect(formatTrackTime(-10)).toBe('0:00');
    expect(formatTrackTime(Number.NaN)).toBe('0:00');
  });
});

describe('parseMusicSettings', () => {
  it('возвращает дефолты при пустом или битом JSON', () => {
    expect(parseMusicSettings(null)).toEqual(MUSIC_DEFAULTS);
    expect(parseMusicSettings('{bad')).toEqual(MUSIC_DEFAULTS);
    expect(parseMusicSettings('null')).toEqual(MUSIC_DEFAULTS);
  });

  it('валидирует и зажимает значения в допустимых границах', () => {
    const parsed = parseMusicSettings(
      JSON.stringify({
        activePlaylistId: 3,
        shuffle: false,
        bgVolume: 150,
        reqVolume: -10,
        muted: true,
        maxDurationSec: 99999,
        minViews: 5000,
        maxPerUser: 0,
        repeatCooldownMin: 15,
        rewardId: 'rew-1',
        rewardTitle: '  My Song  ',
        rewardCost: 1000,
        rewardPaused: true,
      }),
    );
    expect(parsed.activePlaylistId).toBe(3);
    expect(parsed.shuffle).toBe(false);
    expect(parsed.bgVolume).toBe(100);
    expect(parsed.reqVolume).toBe(0);
    expect(parsed.muted).toBe(true);
    expect(parsed.maxDurationSec).toBe(MUSIC_LIMITS.maxDurationSec);
    expect(parsed.minViews).toBe(5000);
    expect(parsed.maxPerUser).toBe(MUSIC_LIMITS.minPerUser);
    expect(parsed.repeatCooldownMin).toBe(15);
    expect(parsed.rewardId).toBe('rew-1');
    expect(parsed.rewardTitle).toBe('My Song');
    expect(parsed.rewardCost).toBe(1000);
    expect(parsed.rewardPaused).toBe(true);
  });
});

describe('checkVideoFilters и rejectReasonText', () => {
  const settings = defaultMusicSettings();

  it('пропускает корректный трек', () => {
    expect(checkVideoFilters(sampleVideo(), settings, emptyCtx())).toEqual({ ok: true });
  });

  it('отклоняет по каждой причине фильтра', () => {
    expect(checkVideoFilters(sampleVideo(), settings, emptyCtx({ totalQueuedCount: MUSIC_LIMITS.maxQueueSize }))).toEqual({
      ok: false,
      reason: 'queue_full',
    });
    expect(checkVideoFilters(sampleVideo(), settings, emptyCtx({ userQueuedCount: settings.maxPerUser }))).toEqual({
      ok: false,
      reason: 'user_limit',
    });
    expect(checkVideoFilters(sampleVideo({ isLive: true }), settings, emptyCtx())).toEqual({ ok: false, reason: 'live' });
    expect(checkVideoFilters(sampleVideo({ embeddable: false }), settings, emptyCtx())).toEqual({
      ok: false,
      reason: 'not_embeddable',
    });
    expect(checkVideoFilters(sampleVideo({ ageRestricted: true }), settings, emptyCtx())).toEqual({
      ok: false,
      reason: 'age_restricted',
    });
    expect(checkVideoFilters(sampleVideo({ blockedInRegion: true }), settings, emptyCtx())).toEqual({
      ok: false,
      reason: 'region_blocked',
    });
    expect(checkVideoFilters(sampleVideo({ durationSec: 0 }), settings, emptyCtx())).toEqual({
      ok: false,
      reason: 'no_duration',
    });
    expect(checkVideoFilters(sampleVideo({ durationSec: 400 }), settings, emptyCtx())).toEqual({
      ok: false,
      reason: 'too_long',
    });
    expect(checkVideoFilters(sampleVideo({ viewCount: 500 }), settings, emptyCtx())).toEqual({
      ok: false,
      reason: 'too_few_views',
    });
    expect(
      checkVideoFilters(sampleVideo(), settings, emptyCtx({ blacklistedVideoIds: new Set(['dQw4w9WgXcQ']) })),
    ).toEqual({ ok: false, reason: 'blacklisted_video' });
    expect(
      checkVideoFilters(sampleVideo(), settings, emptyCtx({ blacklistedChannelIds: new Set(['UC1234567890']) })),
    ).toEqual({ ok: false, reason: 'blacklisted_channel' });
    expect(
      checkVideoFilters(sampleVideo(), settings, emptyCtx({ recentOrQueuedVideoIds: new Set(['dQw4w9WgXcQ']) })),
    ).toEqual({ ok: false, reason: 'duplicate' });
  });

  it('возвращает непустой текст для каждой причины отказа', () => {
    const reasons: MusicRejectReason[] = [
      'live',
      'not_embeddable',
      'age_restricted',
      'region_blocked',
      'too_long',
      'no_duration',
      'too_few_views',
      'blacklisted_video',
      'blacklisted_channel',
      'duplicate',
      'user_limit',
      'queue_full',
    ];
    for (const reason of reasons) {
      expect(rejectReasonText(reason, settings).length).toBeGreaterThan(3);
    }
  });
});

describe('computeTrackProgress', () => {
  it('считает прогресс для играющего трека и трека на паузе', () => {
    expect(
      computeTrackProgress({ durationSec: 100, isPlaying: true, startedAt: 10_000, pausedAtSec: null }, 35_000),
    ).toEqual({ elapsedSec: 25, durationSec: 100, ratio: 0.25 });

    expect(
      computeTrackProgress({ durationSec: 100, isPlaying: false, startedAt: 10_000, pausedAtSec: 40 }, 99_000),
    ).toEqual({ elapsedSec: 40, durationSec: 100, ratio: 0.4 });

    expect(
      computeTrackProgress({ durationSec: 0, isPlaying: true, startedAt: 10_000, pausedAtSec: null }, 20_000),
    ).toEqual({ elapsedSec: 10, durationSec: 0, ratio: 0 });
  });
});
