import type { Viewer } from '../../../generated/prisma/client';
import type { ChatRoles } from '../economy/viewers';

export type CommandContext = {
  viewer: Viewer; // свежая строка из БД на момент сообщения
  displayName: string;
  // Цвет ника в чате (Twitch), для карточки профиля
  color: string;
  // Роли из бейджей этого сообщения (права команд проверяются по ним, а не по базе)
  roles: ChatRoles;
  args: string[];
  reply: (text: string) => Promise<void>;
  // Вернуть зрителю кулдаун: команда не состоялась (например, не хватило монет)
  releaseCooldown: () => void;
};

export type Command = {
  name: string;
  aliases?: string[];
  cooldownMs: number;
  // Кулдаун на зрителя (по умолчанию) или общий на весь чат
  cooldownScope?: 'user' | 'global';
  // Ответ на повтор во время кулдауна — один раз за кулдаун. Без него повтор молча пропускается
  cooldownMessage?: (displayName: string, secondsLeft: number) => string;
  run: (ctx: CommandContext) => Promise<void>;
};
