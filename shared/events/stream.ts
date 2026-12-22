import type { FollowGoalState } from '../followers';
import type { CounterPayload as StreamCounterPayload } from '../counter';
import type { TaskPayload as FocusTaskPayload } from '../task';

// Состояние стрима для шапки. Поля те же, что у `stream:xp-updated` в старом fox-sphere:
// `newXp` — весь накопленный XP стрима, `startXp` и `maxXp` — границы уровня `lvl`.
export type StreamStatePayload = {
  lvl: number;
  newXp: number;
  maxXp: number;
  startXp: number;
};

// Буст XP стрима: `multiplier` раз больше XP за сообщение (зрителю и стриму) до `expiresAt`
// (epoch мс, абсолютный момент: оверлей считает остаток сам). `null` в событии = буста нет
// (отменён командой). Ответ на `stream:get-xp-boost` — тот же формат, `null` = буста нет.
export type XpBoostPayload = {
  multiplier: number;
  expiresAt: number;
};

// Цвета бумаги таймера (`!timer 5 red BRB`); по умолчанию blue. Те же шесть, что в DESIGN.md.
export const TIMER_COLORS = ['amber', 'blue', 'cyan', 'purple', 'red', 'rose'] as const;
export type TimerColor = (typeof TIMER_COLORS)[number];

// Идущий `!timer`. `endsAt` — абсолютный момент окончания (epoch мс), а не остаток: так таймер
// переживает перезагрузку сцены OBS, второй открытый оверлей и рестарт бота. Остаток каждая
// копия оверлея считает сама от часов машины.
export type TimerPayload = {
  title: string;
  color: TimerColor;
  endsAt: number;
  // Есть — таймер на паузе: остаток в мс, `endsAt` тогда только «сейчас + остаток» и не идёт
  pausedLeftMs?: number;
};

export const TIMER_TITLE_MAX = 60;

// Активная цель фолловеров из Twitch Creator Goals; `null` — цели нет или не удалось прочитать.
export type FollowGoalPayload = FollowGoalState | null;

// Текущая задача Focus / Task Chip (`!settask` / `!done` или карточка в админке); `null` — задачи нет.
export type TaskPayload = FocusTaskPayload;

// Счётчик эфира (`!count` / `!count+` / `!count-` или карточка в админке); `null` — счётчик скрыт.
export type CounterPayload = StreamCounterPayload;
