import { describe, expect, it } from 'vitest';
import { isChatReactionPayload } from '../shared/events';
import {
  REACTION_GROUPS,
  REACTION_MAX_TRIGGERS_PER_GROUP,
  createReactionTracker,
  defaultReactionSettings,
  getReactionGroupMeta,
  intensityForViewerCount,
  isReactionCategoryId,
  isReactionGroupId,
  isReactionIntensity,
  matchChatReaction,
  normalizeTrigger,
  parseReactionSettings,
  parseReactionSettingsJson,
  parseReactionSettingsUpdate,
  twitchEmoteUrl,
} from '../shared/reactions';

describe('shared/reactions settings & helpers', () => {
  it('returns defaults and parses valid/invalid JSON safely', () => {
    const defaults = defaultReactionSettings();
    expect(defaults.soundEnabled).toBe(true);
    expect(defaults.soundVolume).toBe(50);
    expect(defaults.channelEmotesEnabled).toBe(true);
    expect(Object.keys(defaults.groups)).toHaveLength(REACTION_GROUPS.length);

    expect(parseReactionSettingsJson(null)).toEqual(defaults);
    expect(parseReactionSettingsJson('{broken')).toEqual(defaults);
    expect(parseReactionSettings('not-an-object')).toEqual(defaults);
  });

  it('clamps volume, sanitizes and deduplicates triggers, and caps count', () => {
    const many = Array.from({ length: REACTION_MAX_TRIGGERS_PER_GROUP + 10 }, (_, i) => `word${i}`);
    const parsed = parseReactionSettings({
      soundEnabled: false,
      soundVolume: 180,
      channelEmotesEnabled: false,
      groups: {
        laugh: { enabled: false, triggers: ['  LUL  ', 'lul', '', 123, '  ахах   ха '] },
        hype: { enabled: true, triggers: many },
        gg: 'bad-entry',
      },
    });

    expect(parsed.soundEnabled).toBe(false);
    expect(parsed.soundVolume).toBe(100);
    expect(parsed.channelEmotesEnabled).toBe(false);
    expect(parsed.groups.laugh.enabled).toBe(false);
    expect(parsed.groups.laugh.triggers).toEqual(['LUL', 'ахах ха']);
    expect(parsed.groups.hype.triggers).toHaveLength(REACTION_MAX_TRIGGERS_PER_GROUP);
    expect(parsed.groups.gg.enabled).toBe(true);

    const lowVol = parseReactionSettings({ soundVolume: -20 });
    expect(lowVol.soundVolume).toBe(0);
    const nanVol = parseReactionSettings({ soundVolume: Number.NaN });
    expect(nanVol.soundVolume).toBe(50);
  });

  it('validates API update payloads strictly', () => {
    expect(parseReactionSettingsUpdate(null)).toBeNull();
    expect(parseReactionSettingsUpdate({ soundEnabled: 'yes' })).toBeNull();
    expect(parseReactionSettingsUpdate({ channelEmotesEnabled: 1 })).toBeNull();
    expect(parseReactionSettingsUpdate({ soundVolume: '50' })).toBeNull();
    expect(parseReactionSettingsUpdate({ groups: [] })).toBeNull();

    const ok = parseReactionSettingsUpdate({ soundEnabled: true, soundVolume: 75 });
    expect(ok?.soundVolume).toBe(75);
  });

  it('validates type guards, metadata and emote URL', () => {
    expect(isReactionGroupId('laugh')).toBe(true);
    expect(isReactionGroupId('channel')).toBe(false);
    expect(isReactionCategoryId('channel')).toBe(true);
    expect(isReactionCategoryId('unknown')).toBe(false);
    expect(isReactionIntensity(1)).toBe(true);
    expect(isReactionIntensity(3)).toBe(true);
    expect(isReactionIntensity(4)).toBe(false);

    expect(getReactionGroupMeta('vibe').defaultEmoteName).toBe('TwitchLit');
    expect(() => getReactionGroupMeta('bad' as never)).toThrow();
    expect(twitchEmoteUrl('425618')).toBe('https://static-cdn.jtvnw.net/emoticons/v2/425618/default/dark/3.0');
    expect(normalizeTrigger('   hello   world  ')).toBe('hello world');

    expect(intensityForViewerCount(1)).toBe(1);
    expect(intensityForViewerCount(2)).toBe(2);
    expect(intensityForViewerCount(3)).toBe(2);
    expect(intensityForViewerCount(4)).toBe(3);
  });
});

describe('matchChatReaction', () => {
  const settings = defaultReactionSettings();
  const channelEmotes = new Set(['emotesv2_fox_1', 'emotesv2_fox_2']);

  it('ignores bot messages, empty text, and bot commands', () => {
    expect(matchChatReaction({ text: 'ахаха', emotes: {}, settings, isBot: true })).toBeNull();
    expect(matchChatReaction({ text: '   ', emotes: {}, settings })).toBeNull();
    expect(matchChatReaction({ text: '!gg', emotes: {}, settings, prefix: '!' })).toBeNull();
    expect(matchChatReaction({ text: '!tlol', emotes: {}, settings, prefix: '!t' })).toBeNull();
  });

  it('prioritizes native Twitch emotes from thematic groups over text triggers', () => {
    const match = matchChatReaction({
      text: 'gg LUL',
      emotes: { '425618': ['3-5'] },
      settings,
      channelEmoteIds: channelEmotes,
    });
    expect(match).toEqual({ category: 'laugh', emoteId: '425618', emoteName: 'LUL' });
  });

  it('matches channel emotes as the 7th group and ignores third-party emotes', () => {
    const own = matchChatReaction({
      text: 'luckyfoxLove привет',
      emotes: { emotesv2_fox_1: ['0-11'] },
      settings,
      channelEmoteIds: channelEmotes,
    });
    expect(own).toEqual({
      category: 'channel',
      emoteId: 'emotesv2_fox_1',
      emoteName: 'luckyfoxLove',
    });

    const disabledChannel = { ...settings, channelEmotesEnabled: false };
    expect(
      matchChatReaction({
        text: 'luckyfoxLove',
        emotes: { emotesv2_fox_1: ['0-11'] },
        settings: disabledChannel,
        channelEmoteIds: channelEmotes,
      }),
    ).toBeNull();

    const thirdParty = matchChatReaction({
      text: 'otherStreamerHi',
      emotes: { emotesv2_other_999: ['0-14'] },
      settings,
      channelEmoteIds: channelEmotes,
    });
    expect(thirdParty).toBeNull();
  });

  it('matches text triggers accurately without false positives on short words', () => {
    // Короткое `f` не должно срабатывать на `fox` или `after`
    expect(matchChatReaction({ text: 'fox after coffee', emotes: {}, settings })).toBeNull();
    expect(matchChatReaction({ text: 'F!', emotes: {}, settings })?.category).toBe('fail');
    expect(matchChatReaction({ text: 'press f to pay respects', emotes: {}, settings })?.category).toBe('fail');

    // Длинные русские основы ловят окончания
    expect(matchChatReaction({ text: 'ахахахах ну ты даёшь', emotes: {}, settings })?.category).toBe('laugh');
    expect(matchChatReaction({ text: 'обняла всех', emotes: {}, settings })?.category).toBe('love');
    expect(matchChatReaction({ text: 'какой <3 момент', emotes: {}, settings })?.category).toBe('love');
    expect(matchChatReaction({ text: 'трек качает', emotes: {}, settings })?.category).toBe('vibe');
  });

  it('skips disabled thematic groups and malformed emote ranges', () => {
    const custom = defaultReactionSettings();
    custom.groups.laugh.enabled = false;
    expect(
      matchChatReaction({
        text: 'ахаха LUL',
        emotes: { '425618': ['bad-range'], '': ['0-1'] },
        settings: custom,
      }),
    ).toBeNull();
  });
});

describe('createReactionTracker', () => {
  it('escalates intensity per category, enforces per-user cooldown, and separates categories', () => {
    const tracker = createReactionTracker(7000, 7000);

    // Вася смеётся -> уровень 1
    expect(tracker.record('u1', 'laugh', 1000)).toEqual({ intensity: 1, uniqueUsers: 1 });
    // Вася спамит через 2 с (даже другой категорией) -> игнор
    expect(tracker.record('u1', 'laugh', 3000)).toBeNull();
    expect(tracker.record('u1', 'hype', 3500)).toBeNull();

    // Петя поддержал смех через 3 с -> уровень 2
    expect(tracker.record('u2', 'laugh', 4000)).toEqual({ intensity: 2, uniqueUsers: 2 });
    // Маша написала хайп -> отдельная категория, остаётся уровень 1
    expect(tracker.record('u3', 'hype', 4500)).toEqual({ intensity: 1, uniqueUsers: 1 });

    // Катя и Олег поддержали смех -> 3 и 4 зрителя (уровень 2 -> уровень 3)
    expect(tracker.record('u4', 'laugh', 5000)).toEqual({ intensity: 2, uniqueUsers: 3 });
    expect(tracker.record('u5', 'laugh', 5500)).toEqual({ intensity: 3, uniqueUsers: 4 });

    // Через 8 секунд после последнего сообщения окно очищается
    expect(tracker.record('u1', 'laugh', 14_000)).toEqual({ intensity: 1, uniqueUsers: 1 });

    tracker.reset();
    expect(tracker.record('u1', 'laugh', 14_100)).toEqual({ intensity: 1, uniqueUsers: 1 });
  });

  it('prunes old user cooldown entries when map exceeds 200 users', () => {
    const tracker = createReactionTracker(7000, 7000);
    for (let i = 0; i < 205; i += 1) {
      tracker.record(`old-${i}`, 'gg', 1000);
    }
    expect(tracker.record('fresh', 'gg', 20_000)).toEqual({ intensity: 1, uniqueUsers: 1 });
  });
});

describe('isChatReactionPayload guard', () => {
  const valid = {
    id: 'msg-1',
    category: 'laugh',
    emoteId: '425618',
    emoteName: 'LUL',
    intensity: 2,
    uniqueUsers: 2,
    timestamp: Date.now(),
  };

  it('accepts valid payload and rejects invalid fields', () => {
    expect(isChatReactionPayload(valid)).toBe(true);
    expect(isChatReactionPayload({ ...valid, category: 'unknown' })).toBe(false);
    expect(isChatReactionPayload({ ...valid, intensity: 4 })).toBe(false);
    expect(isChatReactionPayload({ ...valid, uniqueUsers: 0 })).toBe(false);
    expect(isChatReactionPayload(null)).toBe(false);
  });
});
