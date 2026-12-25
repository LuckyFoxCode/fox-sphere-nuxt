// Виджеты общей сцены `/overlay/scene`, которые можно включать и выключать в админке.
// Новый виджет — новая запись здесь и `v-if="widgets.on('id')"` в сцене.
// Группы для админки: так 14 переключателей не идут одним списком
export const WIDGET_GROUPS = [
  { id: 'base', title: 'Базовое' },
  { id: 'events', title: 'События' },
  { id: 'games', title: 'Игры' },
  { id: 'profile', title: 'Профиль' },
] as const;

export type WidgetGroupId = (typeof WIDGET_GROUPS)[number]['id'];

export type WidgetInfo = {
  id: string;
  group: WidgetGroupId;
  title: string;
  description: string;
  /** Включён, пока в админке его не трогали */
  enabled: boolean;
};

export const WIDGETS = [
  { id: 'chat', group: 'base', title: 'Чат', description: 'Колонка слева внизу с последними сообщениями.', enabled: true },
  { id: 'timer', group: 'base', title: 'Таймер', description: 'Таймер !timer в верхней шапке.', enabled: true },
  { id: 'header', group: 'base', title: 'Шапка стрима', description: 'Банк рулетки, уровень, XP стрима и буст XP справа сверху.', enabled: true },
  { id: 'music', group: 'base', title: 'Музыка', description: 'Плеер «Fox Radio» слева сверху: текущий трек из плейлиста или заказа за баллы.', enabled: true },
  {
    id: 'followgoal',
    group: 'base',
    title: 'Цель фолловеров',
    description: 'Follow Goal из Twitch справа сверху под шапкой (нужно право channel:read:goals).',
    enabled: false,
  },
  {
    id: 'task',
    group: 'base',
    title: 'Задачи эфира',
    description: 'Компактный чеклист «Focus» (до 5 строк) на сценах scene, chatting и brb (!settask / !done).',
    enabled: true,
  },
  {
    id: 'counter',
    group: 'base',
    title: 'Счётчик эфира',
    description: 'Компактный чип с подписью и числом на сценах scene и chatting (!count / !count+ / !count-).',
    enabled: true,
  },
  {
    id: 'tips',
    group: 'base',
    title: 'Подсказки эфира',
    description: 'Вариативные карточки Fox Glass раз в 15–20 минут (команды, герои, боссы, цифры канала и сайт).',
    enabled: true,
  },
  { id: 'heroes', group: 'games', title: 'Герои', description: 'Герои зрителей ходят по нижнему краю.', enabled: true },
  { id: 'alerts', group: 'events', title: 'Алерты', description: 'Follow, рейды, награды и подписки снизу по центру.', enabled: true },
  {
    id: 'reactions',
    group: 'events',
    title: 'Реакции чата',
    description: 'Всплывающие Twitch-эмоуты по эмоциям в чате и эмоутам канала (со звуком при комбо).',
    enabled: true,
  },
  { id: 'roulette', group: 'games', title: 'Рулетка', description: 'Лента призов и экран джекпота по команде !spin.', enabled: true },
  { id: 'lottery', group: 'events', title: 'Лотерея VIP', description: 'Розыгрыш недельных VIP по центру.', enabled: true },
  { id: 'profile', group: 'profile', title: 'Карточка профиля', description: 'Карточка по команде !profile.', enabled: true },
  { id: 'leaderboard', group: 'profile', title: 'Лидерборд', description: 'Топ-5 по награде Flex Leaderboard.', enabled: true },
  { id: 'tower', group: 'games', title: 'Башня', description: 'Арена боя героя справа внизу над полосой героев, по команде !tower.', enabled: true },
  {
    id: 'raidboss', group: 'games',
    title: 'Рейд-босс',
    description: 'Общий босс по центру: герои зрителей бьют его сами, награда делится по вкладу.',
    enabled: true,
  },
  { id: 'shop', group: 'profile', title: 'Магазин героев', description: 'Окно по команде !shop.', enabled: true },
] as const satisfies readonly WidgetInfo[];

export type WidgetId = (typeof WIDGETS)[number]['id'];
export type WidgetStates = Record<WidgetId, boolean>;

// Вид шапки общей сцены `/overlay/scene`: обычный ряд наклеек или компактная информативная плашка
export const HEADER_MODES = ['full', 'minimal'] as const;
export type HeaderMode = (typeof HEADER_MODES)[number];
export const DEFAULT_HEADER_MODE: HeaderMode = 'full';

export const isHeaderMode = (value: unknown): value is HeaderMode =>
  value === 'full' || value === 'minimal';

export const toHeaderMode = (value: unknown): HeaderMode =>
  isHeaderMode(value) ? value : DEFAULT_HEADER_MODE;

export const parseHeaderModeUpdate = (body: unknown): HeaderMode | null => {
  const mode = (body as { mode?: unknown } | null)?.mode;
  return isHeaderMode(mode) ? mode : null;
};

// Вид плеера музыки (`full` | `minimal`) — переключается в админке отдельно от шапки
export const MUSIC_MODES = ['full', 'minimal'] as const;
export type MusicMode = (typeof MUSIC_MODES)[number];
export const DEFAULT_MUSIC_MODE: MusicMode = 'full';

export const isMusicMode = (value: unknown): value is MusicMode =>
  value === 'full' || value === 'minimal';

export const toMusicMode = (value: unknown): MusicMode =>
  isMusicMode(value) ? value : DEFAULT_MUSIC_MODE;

export const parseMusicModeUpdate = (body: unknown): MusicMode | null => {
  const mode = (body as { mode?: unknown } | null)?.mode;
  return isMusicMode(mode) ? mode : null;
};

// Вид виджета Follow Goal (`full` | `minimal`) — переключается в админке отдельно от шапки и плеера
export const FOLLOW_GOAL_MODES = ['full', 'minimal'] as const;
export type FollowGoalMode = (typeof FOLLOW_GOAL_MODES)[number];
export const DEFAULT_FOLLOW_GOAL_MODE: FollowGoalMode = 'full';

export const isFollowGoalMode = (value: unknown): value is FollowGoalMode =>
  value === 'full' || value === 'minimal';

export const toFollowGoalMode = (value: unknown): FollowGoalMode =>
  isFollowGoalMode(value) ? value : DEFAULT_FOLLOW_GOAL_MODE;

export const parseFollowGoalModeUpdate = (body: unknown): FollowGoalMode | null => {
  const mode = (body as { mode?: unknown } | null)?.mode;
  return isFollowGoalMode(mode) ? mode : null;
};

export const defaultWidgets = (): WidgetStates =>
  Object.fromEntries(WIDGETS.map((widget) => [widget.id, widget.enabled])) as WidgetStates;

export const isWidgetId = (value: unknown): value is WidgetId => WIDGETS.some((widget) => widget.id === value);

// Из базы или тела запроса: неизвестные ключи и не-булевы значения отбрасываются, недостающие берут умолчание
export const toWidgets = (value: unknown): WidgetStates => {
  const states = defaultWidgets();
  if (typeof value !== 'object' || value === null) return states;
  for (const [id, on] of Object.entries(value)) {
    if (isWidgetId(id) && typeof on === 'boolean') states[id] = on;
  }
  return states;
};

export const parseWidgetsJson = (json: string | null | undefined): WidgetStates => {
  if (!json) return defaultWidgets();
  try {
    return toWidgets(JSON.parse(json));
  } catch {
    return defaultWidgets();
  }
};

// Запрос админки: один виджет и его новое состояние
export const parseWidgetUpdate = (body: unknown): { id: WidgetId; enabled: boolean } | null => {
  const { id, enabled } = (body ?? {}) as { id?: unknown; enabled?: unknown };
  return isWidgetId(id) && typeof enabled === 'boolean' ? { id, enabled } : null;
};

// Виджеты группы в порядке списка
export const widgetsOfGroup = (group: WidgetGroupId) => WIDGETS.filter((widget) => widget.group === group);
