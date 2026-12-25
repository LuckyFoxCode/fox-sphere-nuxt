// Сезонные события оверлея: тема-праздник с украшениями на общей сцене `/overlay/scene`.
// Новая тема — новая запись в SEASONS и компонент украшений в `app/components/season/`.
export type SeasonDate = { month: number; day: number };

export type SeasonInfo = {
  id: string;
  title: string;
  description: string;
  /** Подсказка для переключателя интенсивности «Лёгкая» / «Полная» в админке */
  intensityHint: string;
  /** Окно режима «авто по датам», обе границы включительно; если `to` раньше `from`, окно переходит через Новый год */
  from: SeasonDate;
  to: SeasonDate;
};

export const SEASONS = [
  {
    id: 'christmas',
    title: 'Рождество и Новый год',
    description:
      'Оверлей: гирлянда по верхней кромке, нарядная ёлочка с подарками справа (вместо базового дерева мира), зимний декор облачков героев и карточек чата. Снег и костёр вынесены в слой «Живой мир». Сайт: гирлянда под шапкой, ёлочка в подвале, шапка на логотипе и плашка Happy New Year; снег — в полной теме.',
    intensityHint: '«Лёгкая»: гирлянда, мягкий свет и нарядная ёлочка. «Полная»: еловые ветки в углах, остролист, подвески, шары и больше подарков.',
    from: { month: 12, day: 1 },
    to: { month: 1, day: 9 },
  },
  {
    id: 'valentine',
    title: 'День святого Валентина',
    description:
      'Оверлей: стеклянный значок под плеером музыки и бархатно-розовые сердечки с искрами по краям; в полной теме ещё верхняя нить с подвесными сердечками. Сайт: плашка на главной, в полной теме ещё сердечки по экрану.',
    intensityHint: '«Лёгкая»: значок и сердечки по краям. «Полная»: ещё верхняя нить с подвесными сердечками и сердечки на сайте.',
    from: { month: 2, day: 7 },
    to: { month: 2, day: 15 },
  },
  {
    id: 'affiliate',
    title: 'Годовщина affiliate',
    description:
      'Личная дата канала: 12 января, год с получения статуса Twitch Affiliate. Оверлей: стеклянный значок с лавровым медальоном и датой под плеером музыки; в полной теме ещё вымпелы по верхнему краю и фольгированное конфетти. Сайт: плашка на главной и конфетти по экрану. До первой годовщины (12 января 2027) на значке стоит «1».',
    intensityHint: '«Лёгкая»: стеклянный значок с датой. «Полная»: ещё вымпелы по верхнему краю и фольгированное конфетти.',
    from: { month: 1, day: 10 },
    to: { month: 1, day: 14 },
  },
  {
    id: 'birthday',
    title: 'День рождения стримера',
    description:
      'Личная дата канала: 18 октября. Оверлей: стеклянный значок с тортиком и датой под плеером музыки; в полной теме ещё праздничные вымпелы по верхнему краю и фольгированное конфетти. Сайт: плашка на главной и конфетти по экрану.',
    intensityHint: '«Лёгкая»: стеклянный значок с тортиком и датой. «Полная»: ещё праздничные вымпелы по верхнему краю и фольгированное конфетти.',
    from: { month: 10, day: 17 },
    to: { month: 10, day: 19 },
  },
] as const satisfies readonly SeasonInfo[];

export type SeasonId = (typeof SEASONS)[number]['id'];

// off — выключено, on — включено всегда, auto — только в окне дат темы (ручное «вкл» и «выкл» главнее дат)
export const SEASON_MODES = ['off', 'auto', 'on'] as const;
export type SeasonMode = (typeof SEASON_MODES)[number];

export const SEASON_INTENSITIES = ['light', 'full'] as const;
export type SeasonIntensity = (typeof SEASON_INTENSITIES)[number];

export type SeasonState = { mode: SeasonMode; intensity: SeasonIntensity };
export type SeasonStates = Record<SeasonId, SeasonState>;

export const defaultSeasons = (): SeasonStates =>
  Object.fromEntries(SEASONS.map((season) => [season.id, { mode: 'off', intensity: 'light' }])) as SeasonStates;

export const isSeasonId = (value: unknown): value is SeasonId => SEASONS.some((season) => season.id === value);
export const isSeasonMode = (value: unknown): value is SeasonMode => SEASON_MODES.some((mode) => mode === value);
export const isSeasonIntensity = (value: unknown): value is SeasonIntensity =>
  SEASON_INTENSITIES.some((intensity) => intensity === value);

// Из базы или тела запроса: неизвестные темы и значения отбрасываются, недостающее берёт умолчание
export const toSeasons = (value: unknown): SeasonStates => {
  const states = defaultSeasons();
  if (typeof value !== 'object' || value === null) return states;
  for (const [id, raw] of Object.entries(value)) {
    if (!isSeasonId(id) || typeof raw !== 'object' || raw === null) continue;
    const { mode, intensity } = raw as { mode?: unknown; intensity?: unknown };
    if (isSeasonMode(mode)) states[id].mode = mode;
    if (isSeasonIntensity(intensity)) states[id].intensity = intensity;
  }
  return states;
};

export const parseSeasonsJson = (json: string | null | undefined): SeasonStates => {
  if (!json) return defaultSeasons();
  try {
    return toSeasons(JSON.parse(json));
  } catch {
    return defaultSeasons();
  }
};

// Запрос админки: одна тема и что в ней меняется (режим, интенсивность или оба)
export type SeasonUpdate = { id: SeasonId; mode?: SeasonMode; intensity?: SeasonIntensity };

export const parseSeasonUpdate = (body: unknown): SeasonUpdate | null => {
  const { id, mode, intensity } = (body ?? {}) as { id?: unknown; mode?: unknown; intensity?: unknown };
  if (!isSeasonId(id)) return null;
  if (mode !== undefined && !isSeasonMode(mode)) return null;
  if (intensity !== undefined && !isSeasonIntensity(intensity)) return null;
  if (mode === undefined && intensity === undefined) return null;
  return { id, ...(mode !== undefined && { mode }), ...(intensity !== undefined && { intensity }) };
};

const dayKey = ({ month, day }: SeasonDate): number => month * 100 + day;

export const isInSeasonWindow = (season: SeasonInfo, date: Date): boolean => {
  const key = dayKey({ month: date.getMonth() + 1, day: date.getDate() });
  const from = dayKey(season.from);
  const to = dayKey(season.to);
  return from <= to ? key >= from && key <= to : key >= from || key <= to;
};

// Что рисовать сейчас: интенсивность или null, если тему показывать не нужно
export const resolveSeason = (season: SeasonInfo, state: SeasonState, date: Date): SeasonIntensity | null => {
  if (state.mode === 'off') return null;
  if (state.mode === 'auto' && !isInSeasonWindow(season, date)) return null;
  return state.intensity;
};

export type ActiveSeason = { id: SeasonId; intensity: SeasonIntensity };

// Главная активная тема для слотов декора, где показывается один акцент (облачка героев, карточки чата).
// При нескольких одновременно включённых темах берётся первая по порядку в SEASONS.
export const getPrimarySeason = (states: SeasonStates, date: Date = new Date()): ActiveSeason | null => {
  for (const season of SEASONS) {
    const intensity = resolveSeason(season, states[season.id], date);
    if (intensity) return { id: season.id, intensity };
  }
  return null;
};
