import type { ApiClient } from '@twurple/api';
import { prisma } from '../core/db';
import { emitEvent } from '../core/socket';
import {
  createReactionTracker,
  defaultReactionSettings,
  matchChatReaction,
  parseReactionSettingsJson,
  type ReactionSettings,
} from '../../../shared/reactions';

const SETTINGS_TTL_MS = 5_000;
const CHANNEL_EMOTES_REFRESH_MS = 60 * 60 * 1_000;

// Интерактивные реакции чата: кэш эмоутов канала из Twitch Helix + чтение настроек из БД + трекер накала
export const createChatReactions = (api: ApiClient, broadcasterId: string) => {
  let channelEmoteIds = new Set<string>();
  let settingsCache: { value: ReactionSettings; expiresAt: number } = {
    value: defaultReactionSettings(),
    expiresAt: 0,
  };
  let refreshTimer: ReturnType<typeof setInterval> | null = null;
  const tracker = createReactionTracker();

  const loadChannelEmotes = async () => {
    if (!broadcasterId) return;
    try {
      const emotes = await api.chat.getChannelEmotes(broadcasterId);
      channelEmoteIds = new Set(emotes.map((emote) => emote.id));
      console.log(`[reactions] эмоутов канала загружено: ${channelEmoteIds.size}`);
    } catch (error) {
      console.error('[reactions] не удалось загрузить эмоуты канала Twitch:', error);
    }
  };

  const start = () => {
    void loadChannelEmotes();
    refreshTimer = setInterval(() => void loadChannelEmotes(), CHANNEL_EMOTES_REFRESH_MS);
    refreshTimer.unref();
  };

  const stop = () => {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  };

  const getSettings = async (): Promise<ReactionSettings> => {
    const now = Date.now();
    if (now < settingsCache.expiresAt) return settingsCache.value;
    try {
      const row = await prisma.systemState.findUnique({
        where: { id: 1 },
        select: { reactions: true },
      });
      const parsed = parseReactionSettingsJson(row?.reactions);
      settingsCache = { value: parsed, expiresAt: now + SETTINGS_TTL_MS };
      return parsed;
    } catch (error) {
      console.error('[reactions] не удалось прочитать настройки реакций из базы:', error);
      return settingsCache.value;
    }
  };

  const handleMessage = async (input: {
    id: string;
    userId: string;
    text: string;
    emotes: Record<string, string[]>;
    isBot: boolean;
    prefix: string;
  }) => {
    const settings = await getSettings();
    const match = matchChatReaction({
      text: input.text,
      emotes: input.emotes,
      settings,
      channelEmoteIds,
      prefix: input.prefix,
      isBot: input.isBot,
    });
    if (!match) return;

    const now = Date.now();
    const tracked = tracker.record(input.userId, match.category, now);
    if (!tracked) return;

    emitEvent('chat:reaction', {
      id: input.id,
      category: match.category,
      emoteId: match.emoteId,
      emoteName: match.emoteName,
      intensity: tracked.intensity,
      uniqueUsers: tracked.uniqueUsers,
      timestamp: now,
    });
  };

  return { start, stop, loadChannelEmotes, handleMessage };
};
