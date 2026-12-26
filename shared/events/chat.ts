import type { ReactionCategoryId, ReactionIntensity } from '../reactions';

export type ChatAnnounceColor = 'blue' | 'green' | 'orange' | 'purple';

// Сообщение в чате канала. Поля те же, что у `chat:message` в старом fox-sphere. `hero` — активный
// герой зрителя (оверлей ставит его на полосу героев; без поля героя нет). `badges` — готовые адреса картинок, `emotes` — как в теге Twitch:
// id смайла → позиции «начало-конец» в тексте (в символах, а не в байтах).
export type ChatMessagePayload = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  color: string;
  text: string;
  badges: string[];
  emotes: Record<string, string[]>;
  timestamp: number;
  userLvl: number;
  isMod: boolean;
  isFollower: boolean;
  isFounder: boolean;
  isSubscriber: boolean;
  isVip: boolean;
  isPermanentVip: boolean;
  isBroadcaster: boolean;
  isBot: boolean;
  isHighlight: boolean;
  isAction: boolean;
  isAnnouncement?: boolean;
  announceColor?: ChatAnnounceColor;
  watchStreak?: { value: number; reward: number };
  hero?: { heroId: string; skin?: string };
};

// Зритель надел другого героя (!use): оверлей меняет спрайт на полосе, не дожидаясь его следующего сообщения
export type HeroChangedPayload = {
  userId: string;
  heroId: string;
  skin?: string;
};

// Начисление XP за сообщение в чате: маленькое всплывающее «+N XP» над героем на оверлее.
// `bonus: true` — сработал пассивный бонус мага (+1 XP).
export type HeroXpGainPayload = {
  userId: string;
  amount: number;
  bonus?: boolean;
};

// Интерактивная реакция чата: бот разобрал эмоцию и посчитал уровень накала (1 / 2 / 3)
export type ChatReactionPayload = {
  id: string;
  category: ReactionCategoryId;
  emoteId: string;
  emoteName: string;
  intensity: ReactionIntensity;
  uniqueUsers: number;
  timestamp: number;
};
