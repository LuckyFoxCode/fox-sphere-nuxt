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

// «Сейчас играет» (/overlay/music). Бот читает системную медиасессию Windows и шлёт состояние.
// `positionMs` уже посчитана читателем (Brave обновляет позицию в системе только на старте трека
// и при перемотке), `sentAt` — Date.now() на момент отправки: по нему оверлей добирает дорогу
// и отбрасывает устаревшее состояние. `artwork` — data URL, и приходит только при смене трека:
// у повторных состояний того же трека он `null`, бот возвращает прежнюю картинку (`mergeNowPlaying`).
// `durationMs = 0` — поток без таймлайна (радио): полоски нет. `null` в событии = скрыть виджет.
export type MusicNowPlayingPayload = {
  title: string;
  artist: string;
  album: string | null;
  artwork: string | null;
  durationMs: number;
  positionMs: number;
  isPlaying: boolean;
  sentAt: number;
};

export const TIMER_TITLE_MAX = 60;
