// Базовый слой «Живой мир» оверлея: 4 времени года + 4 плавные фазы суток с сезонной длиной дня.
// Чистая логика без браузера и БД: используется на сервере, в оверлее, админке и тестах.
import { isSeasonIntensity, type SeasonIntensity } from './seasons';

export const WORLD_SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const;
export type WorldSeason = (typeof WORLD_SEASONS)[number];

export const WORLD_SEASON_MODES = ['off', 'auto', ...WORLD_SEASONS] as const;
export type WorldSeasonMode = (typeof WORLD_SEASON_MODES)[number];

export const DAY_PHASES = ['morning', 'day', 'sunset', 'night'] as const;
export type DayPhase = (typeof DAY_PHASES)[number];

export const DAY_PHASE_MODES = ['auto', ...DAY_PHASES] as const;
export type DayPhaseMode = (typeof DAY_PHASE_MODES)[number];

export type WorldSettings = {
  season: WorldSeasonMode;
  dayPhase: DayPhaseMode;
  intensity: SeasonIntensity;
};

export type WorldUpdate = Partial<WorldSettings>;

export type DaySchedule = {
  /** Начало фазы в минутах от полуночи (локальное время) */
  morning: number;
  day: number;
  sunset: number;
  night: number;
};

export type DayWeights = Record<DayPhase, number>;

export type ResolvedWorld = {
  season: WorldSeason;
  intensity: SeasonIntensity;
  phase: DayPhase;
  weights: DayWeights;
};

export const WORLD_SEASON_META: Record<
  WorldSeason,
  { label: string; monthsLabel: string; summary: string }
> = {
  winter: {
    label: 'Зима',
    monthsLabel: 'дек – фев',
    summary: 'Снежный пол со следами, заснеженная ель, мягкие снежинки и тёплый костёр.',
  },
  spring: {
    label: 'Весна',
    monthsLabel: 'мар – май',
    summary: 'Тёмно-изумрудная трава, цветущее дерево, редкие лепестки и уютный костёр.',
  },
  summer: {
    label: 'Лето',
    monthsLabel: 'июн – авг',
    summary: 'Глубокая трава с полевыми цветами, пышная крона, костёр и тёплые светлячки ночью.',
  },
  autumn: {
    label: 'Осень',
    monthsLabel: 'сен – ноя',
    summary: 'Медно-золотистая листва под ногами, золотистый клён, падающие листья и костёр.',
  },
};

export const DAY_PHASE_META: Record<DayPhase, { label: string }> = {
  morning: { label: 'Утро' },
  day: { label: 'День' },
  sunset: { label: 'Закат' },
  night: { label: 'Ночь' },
};

const hm = (hours: number, minutes: number): number => hours * 60 + minutes;

// Сезонное расписание фаз суток (локальное время, без внешних API)
export const DAY_SCHEDULES: Record<WorldSeason, DaySchedule> = {
  winter: { morning: hm(7, 30), day: hm(11, 0), sunset: hm(15, 30), night: hm(17, 0) },
  spring: { morning: hm(6, 30), day: hm(11, 0), sunset: hm(17, 30), night: hm(19, 30) },
  summer: { morning: hm(5, 30), day: hm(11, 0), sunset: hm(19, 30), night: hm(21, 30) },
  autumn: { morning: hm(6, 30), day: hm(11, 0), sunset: hm(17, 30), night: hm(19, 30) },
};

// Половина окна плавного перехода вокруг границы фазы (итого 24 мин плавного перетекания)
export const PHASE_TRANSITION_HALF_MIN = 12;

export const defaultWorldSettings = (): WorldSettings => ({
  season: 'off',
  dayPhase: 'auto',
  intensity: 'light',
});

export const isWorldSeason = (value: unknown): value is WorldSeason =>
  typeof value === 'string' && (WORLD_SEASONS as readonly string[]).includes(value);

export const isWorldSeasonMode = (value: unknown): value is WorldSeasonMode =>
  typeof value === 'string' && (WORLD_SEASON_MODES as readonly string[]).includes(value);

export const isDayPhase = (value: unknown): value is DayPhase =>
  typeof value === 'string' && (DAY_PHASES as readonly string[]).includes(value);

export const isDayPhaseMode = (value: unknown): value is DayPhaseMode =>
  typeof value === 'string' && (DAY_PHASE_MODES as readonly string[]).includes(value);

export const toWorldSettings = (value: unknown): WorldSettings => {
  const settings = defaultWorldSettings();
  if (typeof value !== 'object' || value === null) return settings;
  const raw = value as { season?: unknown; dayPhase?: unknown; intensity?: unknown };
  if (isWorldSeasonMode(raw.season)) settings.season = raw.season;
  if (isDayPhaseMode(raw.dayPhase)) settings.dayPhase = raw.dayPhase;
  if (isSeasonIntensity(raw.intensity)) settings.intensity = raw.intensity;
  return settings;
};

export const parseWorldSettingsJson = (json: string | null | undefined): WorldSettings => {
  if (!json) return defaultWorldSettings();
  try {
    return toWorldSettings(JSON.parse(json));
  } catch {
    return defaultWorldSettings();
  }
};

export const parseWorldUpdate = (body: unknown): WorldUpdate | null => {
  if (typeof body !== 'object' || body === null) return null;
  const raw = body as { season?: unknown; dayPhase?: unknown; intensity?: unknown };
  if (raw.season !== undefined && !isWorldSeasonMode(raw.season)) return null;
  if (raw.dayPhase !== undefined && !isDayPhaseMode(raw.dayPhase)) return null;
  if (raw.intensity !== undefined && !isSeasonIntensity(raw.intensity)) return null;
  if (raw.season === undefined && raw.dayPhase === undefined && raw.intensity === undefined) return null;
  return {
    ...(raw.season !== undefined && { season: raw.season }),
    ...(raw.dayPhase !== undefined && { dayPhase: raw.dayPhase }),
    ...(raw.intensity !== undefined && { intensity: raw.intensity }),
  };
};

// Календарный сезон по месяцу (локальное время): дек–фев зима, мар–май весна, июн–авг лето, сен–ноя осень
export const getCalendarSeason = (date: Date): WorldSeason => {
  const month = date.getMonth() + 1;
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'autumn';
};

export const resolveWorldSeason = (mode: WorldSeasonMode, date: Date): WorldSeason | null => {
  if (mode === 'off') return null;
  if (mode === 'auto') return getCalendarSeason(date);
  return mode;
};

export const pureDayWeights = (phase: DayPhase): DayWeights => ({
  morning: phase === 'morning' ? 1 : 0,
  day: phase === 'day' ? 1 : 0,
  sunset: phase === 'sunset' ? 1 : 0,
  night: phase === 'night' ? 1 : 0,
});

const smoothstep = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

// Вычисляет текущую фазу и плавные веса (сумма = 1) по минутам от полуночи с учётом сезонного расписания
export const resolveDaylight = (
  season: WorldSeason,
  mode: DayPhaseMode,
  date: Date,
): { phase: DayPhase; weights: DayWeights } => {
  if (mode !== 'auto') {
    return { phase: mode, weights: pureDayWeights(mode) };
  }

  const schedule = DAY_SCHEDULES[season];
  const mins = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
  const boundaries: readonly { at: number; from: DayPhase; to: DayPhase }[] = [
    { at: schedule.morning, from: 'night', to: 'morning' },
    { at: schedule.day, from: 'morning', to: 'day' },
    { at: schedule.sunset, from: 'day', to: 'sunset' },
    { at: schedule.night, from: 'sunset', to: 'night' },
  ];

  // Проверяем попадание в окно плавного перетекания вокруг любой границы
  for (const boundary of boundaries) {
    const delta = mins - boundary.at;
    if (Math.abs(delta) < PHASE_TRANSITION_HALF_MIN) {
      const t = smoothstep((delta + PHASE_TRANSITION_HALF_MIN) / (PHASE_TRANSITION_HALF_MIN * 2));
      const weights: DayWeights = { morning: 0, day: 0, sunset: 0, night: 0 };
      weights[boundary.from] = 1 - t;
      weights[boundary.to] = t;
      return { phase: t >= 0.5 ? boundary.to : boundary.from, weights };
    }
  }

  let phase: DayPhase = 'night';
  if (mins >= schedule.morning && mins < schedule.day) phase = 'morning';
  else if (mins >= schedule.day && mins < schedule.sunset) phase = 'day';
  else if (mins >= schedule.sunset && mins < schedule.night) phase = 'sunset';

  return { phase, weights: pureDayWeights(phase) };
};

export const resolveWorld = (settings: WorldSettings, date: Date = new Date()): ResolvedWorld | null => {
  const season = resolveWorldSeason(settings.season, date);
  if (!season) return null;
  const { phase, weights } = resolveDaylight(season, settings.dayPhase, date);
  return { season, intensity: settings.intensity, phase, weights };
};

// Интенсивность пламени костра (0..1): днём весной/летом еле тлеет (угли и дымок), к закату и ночи разгорается
const CAMPFIRE_BY_SEASON: Record<WorldSeason, DayWeights> = {
  winter: { morning: 0.65, day: 0.5, sunset: 0.9, night: 1 },
  autumn: { morning: 0.6, day: 0.45, sunset: 0.88, night: 1 },
  spring: { morning: 0.36, day: 0.18, sunset: 0.82, night: 1 },
  summer: { morning: 0.32, day: 0.16, sunset: 0.8, night: 1 },
};

export const getCampfireLevel = (season: WorldSeason, weights: DayWeights): number => {
  const table = CAMPFIRE_BY_SEASON[season];
  return (
    table.morning * weights.morning +
    table.day * weights.day +
    table.sunset * weights.sunset +
    table.night * weights.night
  );
};

// Фактор темноты/вечера (0..1): управляет светлячками летом, звёздами на chatting/brb и тёплым кругом света от костра
export const getNightFactor = (weights: DayWeights): number =>
  Math.min(1, weights.night + weights.sunset * 0.38);

export const formatScheduleMinutes = (mins: number): string => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
