// Интерактивные реакции чата на экране: 6 тематических групп + 7-я группа для эмоутов канала.
// Чистая логика (парсер, скользящее окно накала, настройки, валидация) — используется в боте, админке и оверлее.

export const REACTION_GROUP_IDS = ['laugh', 'hype', 'gg', 'fail', 'love', 'vibe'] as const;
export type ReactionGroupId = (typeof REACTION_GROUP_IDS)[number];

export const REACTION_CATEGORY_IDS = [...REACTION_GROUP_IDS, 'channel'] as const;
export type ReactionCategoryId = (typeof REACTION_CATEGORY_IDS)[number];

export type ReactionIntensity = 1 | 2 | 3;

export type ReactionGroupConfig = {
  enabled: boolean;
  triggers: string[];
};

export type ReactionSettings = {
  /** Звук реакций (играет только со 2-го уровня накала) */
  soundEnabled: boolean;
  /** Громкость 0..100 */
  soundVolume: number;
  /** 7-я группа: автоподхват всех эмоутов канала Twitch */
  channelEmotesEnabled: boolean;
  groups: Record<ReactionGroupId, ReactionGroupConfig>;
};

export type ReactionGroupMeta = {
  id: ReactionGroupId;
  title: string;
  description: string;
  defaultEmoteId: string;
  defaultEmoteName: string;
  defaultTriggers: readonly string[];
};

// Параметры окна накала и антиспама
export const REACTION_WINDOW_MS = 7_000;
export const REACTION_USER_COOLDOWN_MS = 7_000;
export const REACTION_SOUND_COOLDOWN_MS = 7_000;
export const REACTION_MAX_ACTIVE_EMOTES = 14;
export const REACTION_MAX_TRIGGERS_PER_GROUP = 40;
export const REACTION_MAX_TRIGGER_LENGTH = 32;
export const REACTION_DEFAULT_SOUND_VOLUME = 50;

// Пороги уровней накала по числу разных зрителей в окне 7 с
export const REACTION_LEVEL2_MIN_USERS = 2;
export const REACTION_LEVEL3_MIN_USERS = 4;

// Сколько эмоутов вылетает за один залп на каждом уровне [min, max]
export const REACTION_BURST_RANGE: Record<ReactionIntensity, readonly [number, number]> = {
  1: [1, 2],
  2: [3, 4],
  3: [6, 7],
};

// Дефолтный эмоут для тестовой кнопки 7-й группы («Эмоуты канала») в /dev/events
export const CHANNEL_SAMPLE_EMOTE = {
  id: '166263',
  name: 'TwitchLit',
} as const;

export const REACTION_GROUPS: readonly ReactionGroupMeta[] = [
  {
    id: 'laugh',
    title: 'Смех',
    description: 'Смешные моменты, мемы и удачные шутки.',
    defaultEmoteId: '425618',
    defaultEmoteName: 'LUL',
    defaultTriggers: ['LUL', '4Head', 'EleGiggle', 'ахах', 'хаха', 'лол', 'lol', 'kekw', 'omegalul'],
  },
  {
    id: 'hype',
    title: 'Хайп и удивление',
    description: 'Крутые моменты, клатчи и неожиданные повороты.',
    defaultEmoteId: '81273',
    defaultEmoteName: 'KomodoHype',
    defaultTriggers: ['KomodoHype', 'PogChamp', 'Kreygasm', 'воу', 'вау', 'ого', 'wow', 'pog', 'хайп'],
  },
  {
    id: 'gg',
    title: 'GG и респект',
    description: 'Победы, удачные ходы и благодарность.',
    defaultEmoteId: '64138',
    defaultEmoteName: 'SeemsGood',
    defaultTriggers: ['SeemsGood', 'HeyGuys', 'gg', 'гг', 'браво', 'clap', 'красава'],
  },
  {
    id: 'fail',
    title: 'Боль / F',
    description: 'Фейлы, поражения и драматичные моменты.',
    defaultEmoteId: '58765',
    defaultEmoteName: 'NotLikeThis',
    defaultTriggers: ['NotLikeThis', 'FailFish', 'WutFace', 'press f', 'rip', 'sadge', 'f', 'ф'],
  },
  {
    id: 'love',
    title: 'Любовь и поддержка',
    description: 'Тёплые слова, сердечки и поддержка стримера.',
    defaultEmoteId: '62835',
    defaultEmoteName: 'BleedPurple',
    defaultTriggers: ['<3', 'BleedPurple', 'VirtualHug', 'мило', 'обнял', 'красота'],
  },
  {
    id: 'vibe',
    title: 'Вайб и музыка',
    description: 'Реакции на крутой трек в Fox Radio и танцы.',
    defaultEmoteId: '166263',
    defaultEmoteName: 'TwitchLit',
    defaultTriggers: ['TwitchLit', 'catJAM', 'pepeJAM', 'ratJAM', 'вайб', 'качает', 'дэнс', 'dance', 'banger'],
  },
] as const;

const GROUP_META_MAP = new Map<ReactionGroupId, ReactionGroupMeta>(
  REACTION_GROUPS.map((group) => [group.id, group]),
);

export const getReactionGroupMeta = (id: ReactionGroupId): ReactionGroupMeta => {
  const found = GROUP_META_MAP.get(id);
  if (!found) throw new Error(`Unknown reaction group: ${id}`);
  return found;
};

export const isReactionGroupId = (value: unknown): value is ReactionGroupId =>
  typeof value === 'string' && GROUP_META_MAP.has(value as ReactionGroupId);

export const isReactionCategoryId = (value: unknown): value is ReactionCategoryId =>
  value === 'channel' || isReactionGroupId(value);

export const isReactionIntensity = (value: unknown): value is ReactionIntensity =>
  value === 1 || value === 2 || value === 3;

/** URL эмоута Twitch v2 в качестве 3.0 (`default` сам отдаёт анимацию для анимированных и статику для обычных) */
export const twitchEmoteUrl = (emoteId: string): string =>
  `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(emoteId)}/default/dark/3.0`;

export const defaultReactionSettings = (): ReactionSettings => ({
  soundEnabled: true,
  soundVolume: REACTION_DEFAULT_SOUND_VOLUME,
  channelEmotesEnabled: true,
  groups: {
    laugh: { enabled: true, triggers: [...getReactionGroupMeta('laugh').defaultTriggers] },
    hype: { enabled: true, triggers: [...getReactionGroupMeta('hype').defaultTriggers] },
    gg: { enabled: true, triggers: [...getReactionGroupMeta('gg').defaultTriggers] },
    fail: { enabled: true, triggers: [...getReactionGroupMeta('fail').defaultTriggers] },
    love: { enabled: true, triggers: [...getReactionGroupMeta('love').defaultTriggers] },
    vibe: { enabled: true, triggers: [...getReactionGroupMeta('vibe').defaultTriggers] },
  },
});

export const normalizeTrigger = (raw: string): string =>
  raw.trim().replace(/\s+/g, ' ').slice(0, REACTION_MAX_TRIGGER_LENGTH);

const sanitizeTriggers = (raw: unknown, fallback: readonly string[]): string[] => {
  if (!Array.isArray(raw)) return [...fallback];
  const seen = new Set<string>();
  const list: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = normalizeTrigger(item);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(cleaned);
    if (list.length >= REACTION_MAX_TRIGGERS_PER_GROUP) break;
  }
  return list;
};

const clampVolume = (value: unknown, fallback: number): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parseReactionSettings = (raw: unknown): ReactionSettings => {
  const defaults = defaultReactionSettings();
  if (!isRecord(raw)) return defaults;

  const rawGroups = isRecord(raw.groups) ? raw.groups : {};
  const groups = { ...defaults.groups };

  for (const id of REACTION_GROUP_IDS) {
    const entry = rawGroups[id];
    if (!isRecord(entry)) continue;
    const meta = getReactionGroupMeta(id);
    groups[id] = {
      enabled: typeof entry.enabled === 'boolean' ? entry.enabled : true,
      triggers: sanitizeTriggers(entry.triggers, meta.defaultTriggers),
    };
  }

  return {
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : defaults.soundEnabled,
    soundVolume: clampVolume(raw.soundVolume, defaults.soundVolume),
    channelEmotesEnabled:
      typeof raw.channelEmotesEnabled === 'boolean'
        ? raw.channelEmotesEnabled
        : defaults.channelEmotesEnabled,
    groups,
  };
};

export const parseReactionSettingsJson = (raw: string | null | undefined): ReactionSettings => {
  if (!raw) return defaultReactionSettings();
  try {
    return parseReactionSettings(JSON.parse(raw));
  } catch {
    return defaultReactionSettings();
  }
};

export const parseReactionSettingsUpdate = (body: unknown): ReactionSettings | null => {
  if (!isRecord(body)) return null;
  if (
    body.soundEnabled !== undefined && typeof body.soundEnabled !== 'boolean'
  ) return null;
  if (
    body.channelEmotesEnabled !== undefined && typeof body.channelEmotesEnabled !== 'boolean'
  ) return null;
  if (
    body.soundVolume !== undefined &&
    (typeof body.soundVolume !== 'number' || !Number.isFinite(body.soundVolume))
  ) {
    return null;
  }
  if (body.groups !== undefined && !isRecord(body.groups)) return null;
  return parseReactionSettings(body);
};

export const intensityForViewerCount = (uniqueUsers: number): ReactionIntensity => {
  if (uniqueUsers >= REACTION_LEVEL3_MIN_USERS) return 3;
  if (uniqueUsers >= REACTION_LEVEL2_MIN_USERS) return 2;
  return 1;
};

type ExtractedEmote = {
  id: string;
  name: string;
};

// Достаёт уникальные нативные Twitch-эмоуты из `msg.emoteOffsets` по индексам символов (code points)
const extractEmotes = (text: string, emotes: Record<string, string[]>): ExtractedEmote[] => {
  const chars = Array.from(text);
  const result: ExtractedEmote[] = [];

  for (const [id, ranges] of Object.entries(emotes)) {
    if (!id || !Array.isArray(ranges) || ranges.length === 0) continue;
    const first = ranges[0];
    if (typeof first !== 'string') continue;
    const [startStr, endStr] = first.split('-');
    const start = Number(startStr);
    const end = Number(endStr);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start) continue;
    const name = chars.slice(start, end + 1).join('').trim();
    if (name) result.push({ id, name });
  }

  return result;
};

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const HAS_WORD_CHAR = /[\p{L}\p{N}]/u;

// Проверка текстового триггера:
// - символьные (`<3`): вхождение в любом месте;
// - короткие (<= 3 символов, вроде `f`, `gg`, `lol`, `вау`) и многословные (`press f`): точное совпадение по границам слов;
// - длинные (>= 4 символов, вроде `ахах`, `хаха`, `вайб`, `обнял`): совпадение от начала слова (ловит `ахахаха`, `обняла`).
const matchesTextTrigger = (lowerText: string, trigger: string): boolean => {
  const lowerTrigger = trigger.toLowerCase();
  if (!HAS_WORD_CHAR.test(lowerTrigger)) {
    return lowerText.includes(lowerTrigger);
  }
  const escaped = escapeRegex(lowerTrigger);
  const isSingleLongWord = !lowerTrigger.includes(' ') && Array.from(lowerTrigger).length >= 4;
  const pattern = isSingleLongWord
    ? `(?<![\\p{L}\\p{N}_])${escaped}`
    : `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`;
  return new RegExp(pattern, 'u').test(lowerText);
};

export type ReactionMatch = {
  category: ReactionCategoryId;
  emoteId: string;
  emoteName: string;
};

export type MatchChatReactionInput = {
  text: string;
  emotes: Record<string, string[]>;
  settings: ReactionSettings;
  channelEmoteIds?: ReadonlySet<string>;
  prefix?: string;
  isBot?: boolean;
};

export const matchChatReaction = ({
  text,
  emotes,
  settings,
  channelEmoteIds,
  prefix = '!',
  isBot = false,
}: MatchChatReactionInput): ReactionMatch | null => {
  if (isBot) return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (prefix && trimmed.startsWith(prefix)) return null;

  const nativeEmotes = extractEmotes(text, emotes);

  // 1. Приоритет: нативный эмоут Twitch, чьё имя есть в триггерах включённой тематической группы
  if (nativeEmotes.length > 0) {
    for (const id of REACTION_GROUP_IDS) {
      const group = settings.groups[id];
      if (!group.enabled || group.triggers.length === 0) continue;
      const triggerSet = new Set(group.triggers.map((t) => t.toLowerCase()));
      const found = nativeEmotes.find((emote) => triggerSet.has(emote.name.toLowerCase()));
      if (found) {
        return { category: id, emoteId: found.id, emoteName: found.name };
      }
    }

    // 2. Эмоуты самого канала (7-я группа): фолловерские, сабовские, анимированные
    if (settings.channelEmotesEnabled && channelEmoteIds && channelEmoteIds.size > 0) {
      const channelEmote = nativeEmotes.find((emote) => channelEmoteIds.has(emote.id));
      if (channelEmote) {
        return { category: 'channel', emoteId: channelEmote.id, emoteName: channelEmote.name };
      }
    }
  }

  // 3. Текстовые триггеры (слова и названия 7TV/BTTV)
  const lowerText = trimmed.toLowerCase();
  for (const id of REACTION_GROUP_IDS) {
    const group = settings.groups[id];
    if (!group.enabled || group.triggers.length === 0) continue;
    if (group.triggers.some((trigger) => matchesTextTrigger(lowerText, trigger))) {
      const meta = getReactionGroupMeta(id);
      return {
        category: id,
        emoteId: meta.defaultEmoteId,
        emoteName: meta.defaultEmoteName,
      };
    }
  }

  return null;
};

export type ReactionTrackResult = {
  intensity: ReactionIntensity;
  uniqueUsers: number;
};

// Скользящее окно накала по каждой категории отдельно + общий личный кулдаун зрителя
export const createReactionTracker = (
  windowMs = REACTION_WINDOW_MS,
  userCooldownMs = REACTION_USER_COOLDOWN_MS,
) => {
  const userLastAt = new Map<string, number>();
  const categoryWindows = new Map<ReactionCategoryId, Map<string, number>>();

  const record = (
    userId: string,
    category: ReactionCategoryId,
    now = Date.now(),
  ): ReactionTrackResult | null => {
    const last = userLastAt.get(userId);
    if (last !== undefined && now - last < userCooldownMs) {
      return null;
    }

    let windowMap = categoryWindows.get(category);
    if (!windowMap) {
      windowMap = new Map<string, number>();
      categoryWindows.set(category, windowMap);
    }

    for (const [uid, ts] of windowMap.entries()) {
      if (now - ts >= windowMs) windowMap.delete(uid);
    }

    userLastAt.set(userId, now);
    windowMap.set(userId, now);

    // Периодически подчищаем старые записи кулдаунов, чтобы Map не росла за долгий стрим
    if (userLastAt.size > 200) {
      for (const [uid, ts] of userLastAt.entries()) {
        if (now - ts >= userCooldownMs) userLastAt.delete(uid);
      }
    }

    const uniqueUsers = windowMap.size;
    return {
      intensity: intensityForViewerCount(uniqueUsers),
      uniqueUsers,
    };
  };

  const reset = () => {
    userLastAt.clear();
    categoryWindows.clear();
  };

  return { record, reset };
};
