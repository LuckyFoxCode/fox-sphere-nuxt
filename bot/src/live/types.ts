import type { ChatClient } from '@twurple/chat';
import type { createBotOverlayChat } from '../twitch/botMessages';

// То, что нужно каждому обработчику живого бота: чат Twitch, канал и показ сообщения бота в чате оверлея
export type LiveBase = {
  chat: ChatClient;
  channel: string;
  showBotMessage: ReturnType<typeof createBotOverlayChat>;
};
