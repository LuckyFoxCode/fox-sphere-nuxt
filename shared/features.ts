// Единый список функций и виджетов с ярлыками стадии и версией появления.
// Менять стадию или добавлять функцию — правка одной строки здесь (правила — в CLAUDE.md, «Версии и ярлыки»).
// Функции без записи считаются стабильными и без ярлыка.
export type FeatureStage = 'stable' | 'beta';

export type FeatureInfo = {
  /** Стадия: stable — готово (ярлыка нет), beta — ещё чинится, тестируется или балансируется */
  stage: FeatureStage;
  /** Версия проекта, в которой функция появилась. По ней же гаснет ярлык NEW */
  since: string;
};

/** Ярлык NEW висит, пока текущая версия новее версии появления меньше чем на четыре минорных шага */
export const NEW_MINOR_STEPS = 4;

// Ключ: `widget:<id>` для виджета сцены (id из shared/widgets.ts), остальное — произвольный id функции
export const FEATURES = {
  'tower-fruit': { stage: 'stable', since: '0.4.0' },
  'achievement-alert': { stage: 'stable', since: '0.5.0' },
  events: { stage: 'stable', since: '0.1.0' },
  games: { stage: 'stable', since: '0.3.0' },
  economy: { stage: 'stable', since: '0.8.0' },
  duel: { stage: 'stable', since: '0.6.0' },
  'raid-boss': { stage: 'stable', since: '0.7.0' },
  'widget:raidboss': { stage: 'stable', since: '0.7.0' },
  'admin-palettes': { stage: 'stable', since: '0.8.0' },
  campfire: { stage: 'stable', since: '0.9.0' },
  'viewer-site': { stage: 'stable', since: '0.10.0' },
  'site-christmas': { stage: 'stable', since: '0.13.0' },
  'site-locale': { stage: 'stable', since: '0.14.0' },
  'season-valentine': { stage: 'stable', since: '0.15.1' },
  'error-log': { stage: 'stable', since: '0.16.0' },
  'season-dates': { stage: 'stable', since: '0.15.0' },
  'site-changelog': { stage: 'stable', since: '0.17.0' },
  'overlay-header-mode': { stage: 'stable', since: '0.18.0' },
  'unfollowed-viewers': { stage: 'stable', since: '0.19.0' },
  music: { stage: 'stable', since: '0.21.0' },
  'widget:music': { stage: 'stable', since: '0.21.0' },
  'overlay-music-mode': { stage: 'stable', since: '0.22.0' },
  'widget:followgoal': { stage: 'beta', since: '0.24.0' },
  'overlay-follow-goal-mode': { stage: 'beta', since: '0.24.0' },
  'stream-scenes': { stage: 'beta', since: '0.25.0' },
  'widget:task': { stage: 'beta', since: '0.26.0' },
  'widget:counter': { stage: 'beta', since: '0.27.0' },
  'site-achievements': { stage: 'beta', since: '0.28.0' },
  'site-guide': { stage: 'beta', since: '0.29.0' },
  'widget:tips': { stage: 'beta', since: '0.30.0' },
  'hero-roster': { stage: 'beta', since: '0.31.0' },
  'season-overlay-decor': { stage: 'beta', since: '0.32.0' },
  'widget:reactions': { stage: 'beta', since: '0.33.0' },
  'living-world': { stage: 'beta', since: '0.34.0' },
  'raid-boss-modifiers': { stage: 'beta', since: '0.35.0' },
  'hero-passives': { stage: 'beta', since: '0.36.0' },
  'tower-act2': { stage: 'beta', since: '0.37.0' },
  'hero-ascension': { stage: 'beta', since: '0.38.0' },
  'tower-party': { stage: 'beta', since: '0.39.0' },
  'twitch-extension': { stage: 'beta', since: '0.40.0' },
} as const satisfies Record<string, FeatureInfo>;

export type FeatureId = keyof typeof FEATURES;

export const STAGE_LABELS: Record<Exclude<FeatureStage, 'stable'>, string> = {
  beta: 'Beta',
};

const parseVersion = (version: string): [number, number] | null => {
  const match = /^(\d+)\.(\d+)\./.exec(version);
  return match ? [Number(match[1]), Number(match[2])] : null;
};

/** NEW по версии, не по дате: показываем, пока минорная версия проекта ушла от версии функции меньше чем на четыре шага */
export const isNewFeature = (since: string, current: string): boolean => {
  const from = parseVersion(since);
  const now = parseVersion(current);
  if (!from || !now || from[0] !== now[0]) return false;
  const steps = now[1] - from[1];
  return steps >= 0 && steps < NEW_MINOR_STEPS;
};
