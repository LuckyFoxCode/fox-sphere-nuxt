// Каталог героев: цены, характеристики, роли, доступ, эволюции и спрайтшиты.
// В БД лежит только `heroId` строкой и `skinTier` (ViewerHero).
export type HeroSpriteSheet = {
  // Путь от корня сайта: файлы лежат в public/
  path: string;
  frames: number;
  frameRate: number;
  columns: number;
  rows: number;
};

export type HeroSpriteGeometry = {
  frameWidth: number;
  frameHeight: number;
  scale: number;
};

export type HeroRole = 'tank' | 'assassin' | 'fighter' | 'mage' | 'ranger';

// Кто может получить героя:
// - all: обычный герой (бесплатный стартовый или покупка за монеты)
// - sub: бесплатно для подписчиков Twitch на время активной подписки
// - mod: бесплатно для модераторов канала на время роли
// - supermod: бесплатно для бота / супермодератора канала
export type HeroAccess = 'all' | 'sub' | 'mod' | 'supermod';

export type HeroEvolution = {
  minLevel: number;
  // Подпапка внутри public/assets/heroes/<id>/<suffix>/
  suffix: string;
};

export type HeroAccessContext = {
  isBroadcaster?: boolean;
  isSubscriber?: boolean;
  isMod?: boolean;
  isBot?: boolean;
};

// Четыре стата есть у каждого героя; класс — это другие значения, а не другие поля.
export type HeroStats = {
  health: number;
  attack: number;
  defense: number;
  speed: number;
};

export type HeroAscension = 0 | 1 | 2;

export const HERO_ASCENSION_MAX: HeroAscension = 2;
export const HERO_ASCENSION_MIN_LEVEL = 50;
export const HERO_ASCENSION_COSTS: Readonly<Record<1 | 2, number>> = {
  1: 1500,
  2: 2000,
};

export type HeroDefinition = HeroSpriteGeometry & {
  id: string;
  name: string;
  role: HeroRole;
  access: HeroAccess;
  // false — герой уже упакован и сбалансирован, но скрыт от обычных зрителей до релиза
  released: boolean;
  price: number;
  maxLevel: number;
  baseStats: HeroStats;
  growth: Omit<HeroStats, 'speed'>;
  evolutions?: readonly HeroEvolution[];
  // Множители HP/ATK/DEF на Lv 50 для Возвышения (★ — редкий уровень, ★★ — эпический); только у 6 базовых героев
  ascensionMultipliers?: readonly [number, number];
  idle: HeroSpriteSheet;
  walk: HeroSpriteSheet;
  // Вид спереди для круглых превью (карточка профиля): idle — три четверти и в маленьком кружке плох.
  // Без него берётся первый кадр idle.
  portrait?: HeroSpriteSheet;
};

type HeroCatalogEntry = Omit<HeroDefinition, keyof HeroSpriteGeometry | 'idle' | 'walk' | 'portrait'> & {
  hasPortrait?: boolean;
};

const SPRITES: HeroSpriteGeometry = {
  frameWidth: 480,
  frameHeight: 480,
  scale: 0.25,
};

const STANDARD_EVOLUTIONS: readonly HeroEvolution[] = [
  { minLevel: 15, suffix: 'lv15' },
  { minLevel: 50, suffix: 'lv50' },
];

const sheetFor = (folder: string, file: 'idle' | 'walking' | 'front'): HeroSpriteSheet =>
  file === 'walking'
    ? { path: `assets/heroes/${folder}/walking.webp`, frames: 20, frameRate: 16, columns: 4, rows: 5 }
    : { path: `assets/heroes/${folder}/${file}.webp`, frames: 16, frameRate: 12, columns: 4, rows: 4 };

const entries: readonly HeroCatalogEntry[] = [
  // --- Стартовые (уже в игре, без эволюций, доступно Возвышение на Lv 50) ---
  {
    id: 'assassin',
    name: 'Assassin',
    role: 'fighter',
    access: 'all',
    released: true,
    price: 0,
    maxLevel: 50,
    baseStats: { health: 100, attack: 12, defense: 6, speed: 1.0 },
    growth: { health: 9, attack: 1.2, defense: 0.6 },
    ascensionMultipliers: [1.32, 1.6],
    hasPortrait: true,
  },
  {
    id: 'robber',
    name: 'Robber',
    role: 'tank',
    access: 'all',
    released: true,
    price: 300,
    maxLevel: 50,
    baseStats: { health: 140, attack: 10, defense: 10, speed: 0.8 },
    growth: { health: 14, attack: 1.0, defense: 1.0 },
    ascensionMultipliers: [1.18, 1.34],
    hasPortrait: true,
  },
  {
    id: 'thug',
    name: 'Thug',
    role: 'assassin',
    access: 'all',
    released: true,
    price: 800,
    maxLevel: 50,
    baseStats: { health: 80, attack: 18, defense: 3, speed: 1.25 },
    growth: { health: 7, attack: 1.8, defense: 0.3 },
    ascensionMultipliers: [1.14, 1.28],
    hasPortrait: true,
  },

  // --- Новые базовые (гоблины, без эволюций, открыты сразу, доступно Возвышение на Lv 50) ---
  {
    id: 'goblin-male',
    name: 'Goblin Male',
    role: 'assassin',
    access: 'all',
    released: true,
    price: 400,
    maxLevel: 50,
    baseStats: { health: 90, attack: 16, defense: 4, speed: 1.2 },
    growth: { health: 8.5, attack: 1.6, defense: 0.4 },
    ascensionMultipliers: [1.18, 1.32],
  },
  {
    id: 'goblin-female',
    name: 'Goblin Female',
    role: 'fighter',
    access: 'all',
    released: true,
    price: 600,
    maxLevel: 50,
    baseStats: { health: 105, attack: 14, defense: 6, speed: 1.15 },
    growth: { health: 10, attack: 1.4, defense: 0.6 },
    ascensionMultipliers: [1.16, 1.31],
  },
  {
    id: 'chief-goblin',
    name: 'Chief Goblin',
    role: 'tank',
    access: 'all',
    released: true,
    price: 900,
    maxLevel: 50,
    baseStats: { health: 135, attack: 12, defense: 9, speed: 0.9 },
    growth: { health: 13, attack: 1.2, defense: 0.9 },
    ascensionMultipliers: [1.11, 1.28],
  },

  // --- Эволюционные: редкие (2000 монет, Lv 1 -> Lv 15 -> Lv 50, пока скрыты) ---
  {
    id: 'zombie-villager',
    name: 'Zombie Villager',
    role: 'fighter',
    access: 'all',
    released: false,
    price: 2000,
    maxLevel: 50,
    baseStats: { health: 150, attack: 13, defense: 7, speed: 0.85 },
    growth: { health: 14.5, attack: 1.3, defense: 0.7 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'skeleton-warrior',
    name: 'Skeleton Warrior',
    role: 'fighter',
    access: 'all',
    released: false,
    price: 2000,
    maxLevel: 50,
    baseStats: { health: 120, attack: 16, defense: 8, speed: 1.05 },
    growth: { health: 11.5, attack: 1.6, defense: 0.8 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'skeleton-crusader',
    name: 'Skeleton Crusader',
    role: 'tank',
    access: 'all',
    released: false,
    price: 2000,
    maxLevel: 50,
    baseStats: { health: 155, attack: 12, defense: 12, speed: 0.85 },
    growth: { health: 15, attack: 1.2, defense: 1.2 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'forest-ranger',
    name: 'Forest Ranger',
    role: 'ranger',
    access: 'all',
    released: false,
    price: 2000,
    maxLevel: 50,
    baseStats: { health: 100, attack: 19, defense: 5, speed: 1.25 },
    growth: { health: 9.5, attack: 1.9, defense: 0.5 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'bloody-alchemist',
    name: 'Bloody Alchemist',
    role: 'assassin',
    access: 'all',
    released: false,
    price: 2000,
    maxLevel: 50,
    baseStats: { health: 95, attack: 21, defense: 4, speed: 1.15 },
    growth: { health: 9, attack: 2.1, defense: 0.4 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'seer',
    name: 'Seer',
    role: 'mage',
    access: 'all',
    released: false,
    price: 2000,
    maxLevel: 50,
    baseStats: { health: 110, attack: 18, defense: 7, speed: 1.15 },
    growth: { health: 10.5, attack: 1.8, defense: 0.7 },
    evolutions: STANDARD_EVOLUTIONS,
  },

  // --- Эволюционные: эпические (3000 монет, Lv 1 -> Lv 15 -> Lv 50, пока скрыты) ---
  {
    id: 'golem',
    name: 'Golem',
    role: 'tank',
    access: 'all',
    released: false,
    price: 3000,
    maxLevel: 50,
    baseStats: { health: 180, attack: 12, defense: 13, speed: 0.75 },
    growth: { health: 17.5, attack: 1.2, defense: 1.3 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'minotaur',
    name: 'Minotaur',
    role: 'tank',
    access: 'all',
    released: false,
    price: 3000,
    maxLevel: 50,
    baseStats: { health: 165, attack: 15, defense: 10, speed: 0.85 },
    growth: { health: 16, attack: 1.5, defense: 1.0 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'valkyrie',
    name: 'Valkyrie',
    role: 'fighter',
    access: 'all',
    released: false,
    price: 3000,
    maxLevel: 50,
    baseStats: { health: 135, attack: 18, defense: 9, speed: 1.15 },
    growth: { health: 13, attack: 1.8, defense: 0.9 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'dark-oracle',
    name: 'Dark Oracle',
    role: 'mage',
    access: 'all',
    released: false,
    price: 3000,
    maxLevel: 50,
    baseStats: { health: 110, attack: 20, defense: 7, speed: 1.1 },
    growth: { health: 10.5, attack: 2.0, defense: 0.7 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'reaper-man',
    name: 'Reaper',
    role: 'assassin',
    access: 'all',
    released: false,
    price: 3000,
    maxLevel: 50,
    baseStats: { health: 100, attack: 22, defense: 5, speed: 1.3 },
    growth: { health: 9.5, attack: 2.2, defense: 0.5 },
    evolutions: STANDARD_EVOLUTIONS,
  },
  {
    id: 'necromancer',
    name: 'Necromancer',
    role: 'mage',
    access: 'all',
    released: false,
    price: 3000,
    maxLevel: 50,
    baseStats: { health: 120, attack: 21, defense: 7, speed: 1.1 },
    growth: { health: 11.5, attack: 2.1, defense: 0.7 },
    evolutions: STANDARD_EVOLUTIONS,
  },

  // --- Подписчики Twitch (Fallen Angels, по силе как эпические, бесплатно на время подписки) ---
  {
    id: 'fallen-maiden',
    name: 'Fallen Maiden',
    role: 'assassin',
    access: 'sub',
    released: true,
    price: 0,
    maxLevel: 50,
    baseStats: { health: 110, attack: 20, defense: 6, speed: 1.25 },
    growth: { health: 10.5, attack: 2.0, defense: 0.6 },
  },
  {
    id: 'fallen-monk',
    name: 'Fallen Monk',
    role: 'fighter',
    access: 'sub',
    released: true,
    price: 0,
    maxLevel: 50,
    baseStats: { health: 135, attack: 17, defense: 10, speed: 1.05 },
    growth: { health: 13, attack: 1.7, defense: 1.0 },
  },
  {
    id: 'fallen-king',
    name: 'Fallen King',
    role: 'tank',
    access: 'sub',
    released: true,
    price: 0,
    maxLevel: 50,
    baseStats: { health: 165, attack: 16, defense: 11, speed: 0.9 },
    growth: { health: 16, attack: 1.6, defense: 1.1 },
  },

  // --- Ролевые (модераторы и бот / супермод, бесплатно пока есть роль) ---
  {
    id: 'goblin',
    name: 'Goblin',
    role: 'assassin',
    access: 'mod',
    released: true,
    price: 0,
    maxLevel: 50,
    baseStats: { health: 105, attack: 19, defense: 6, speed: 1.25 },
    growth: { health: 10, attack: 1.9, defense: 0.6 },
  },
  {
    id: 'ogre',
    name: 'Ogre',
    role: 'tank',
    access: 'mod',
    released: true,
    price: 0,
    maxLevel: 50,
    baseStats: { health: 175, attack: 14, defense: 12, speed: 0.8 },
    growth: { health: 17, attack: 1.4, defense: 1.2 },
  },
  {
    id: 'orc',
    name: 'Orc',
    role: 'fighter',
    access: 'supermod',
    released: true,
    price: 0,
    maxLevel: 50,
    baseStats: { health: 150, attack: 18, defense: 9, speed: 1.0 },
    growth: { health: 14.5, attack: 1.8, defense: 0.9 },
  },
];

export const HEROES: readonly HeroDefinition[] = entries.map(({ hasPortrait, ...entry }) => ({
  ...entry,
  ...SPRITES,
  idle: sheetFor(entry.id, 'idle'),
  walk: sheetFor(entry.id, 'walking'),
  ...(hasPortrait ? { portrait: sheetFor(entry.id, 'front') } : {}),
}));

export const DEFAULT_HERO_ID = HEROES[0]?.id ?? '';
export const BOT_DEFAULT_HERO_ID = 'orc';

const heroesById = new Map<string, HeroDefinition>(HEROES.map((hero) => [hero.id, hero]));

// Бесплатный герой, которого получает каждый новый зритель
export const getDefaultHero = (): HeroDefinition => {
  const hero = heroesById.get(DEFAULT_HERO_ID);
  if (!hero) throw new Error(`Героя по умолчанию "${DEFAULT_HERO_ID}" нет в каталоге`);
  return hero;
};

// Для отрисовки: id из БД, которого уже нет в каталоге, даёт героя по умолчанию, а не пустоту
export const getHeroById = (id: string): HeroDefinition => heroesById.get(id) ?? getDefaultHero();

// Для разбора команд: `getHeroById` на опечатку молча отдал бы героя по умолчанию, и
// `!buy hero tugg` «купил» бы его. Поэтому здесь неизвестное имя — undefined.
export const findHeroByTerm = (term: string): HeroDefinition | undefined => {
  const needle = term.trim().toLowerCase();
  return heroesById.get(needle) ?? HEROES.find((hero) => hero.name.toLowerCase() === needle);
};

export const isKnownHeroId = (id: string): boolean => heroesById.has(id);

// Переопределения видимости героев из админки (SystemState.releasedHeroes)
export type HeroReleaseOverrides = Record<string, boolean>;

export const parseHeroReleasesJson = (raw: string | null | undefined): HeroReleaseOverrides => {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const out: HeroReleaseOverrides = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (heroesById.has(id) && typeof value === 'boolean') out[id] = value;
    }
    return out;
  } catch {
    return {};
  }
};

export const parseHeroReleaseUpdate = (body: unknown): { id: string; released: boolean } | null => {
  if (typeof body !== 'object' || body === null) return null;
  const record = body as Record<string, unknown>;
  if (typeof record.id !== 'string' || !heroesById.has(record.id)) return null;
  if (typeof record.released !== 'boolean') return null;
  // Бесплатного стартового героя скрывать нельзя — его получает каждый новый зритель
  if (record.id === DEFAULT_HERO_ID && !record.released) return null;
  return { id: record.id, released: record.released };
};

export const isHeroReleased = (hero: HeroDefinition, overrides?: HeroReleaseOverrides): boolean =>
  overrides?.[hero.id] ?? hero.released;

// Открытые для показа на сайте герои (включая сабских и ролевых)
export const getReleasedHeroes = (overrides?: HeroReleaseOverrides): HeroDefinition[] =>
  HEROES.filter((hero) => isHeroReleased(hero, overrides));

// Герои, которых можно купить в магазине (открытые и доступные всем)
export const getShopHeroes = (overrides?: HeroReleaseOverrides): HeroDefinition[] =>
  HEROES.filter((hero) => isHeroReleased(hero, overrides) && hero.access === 'all');

// Может ли зритель использовать этого героя прямо сейчас (стример может любого)
export const canAccessHero = (hero: HeroDefinition, ctx: HeroAccessContext = {}): boolean => {
  if (ctx.isBroadcaster) return true;
  if (hero.access === 'all') return true;
  if (hero.access === 'sub') return Boolean(ctx.isSubscriber);
  if (hero.access === 'mod') return Boolean(ctx.isMod);
  if (hero.access === 'supermod') return Boolean(ctx.isBot);
  return false;
};

// Выдаётся ли герой бесплатно по роли/подписке (не покупается за монеты)
export const isRoleGrantedHero = (hero: HeroDefinition): boolean => hero.access !== 'all';

// Доступные игроку уровни скинов этого героя (1 — базовый, плюс открытые эволюции)
export const getUnlockedSkinTiers = (hero: HeroDefinition, level = 1): number[] => {
  const tiers = [1];
  for (const evo of hero.evolutions ?? []) {
    if (level >= evo.minLevel) tiers.push(evo.minLevel);
  }
  return tiers;
};

// Подпапка скина ('' для базового, 'lv15' / 'lv50' для эволюций).
// `selectedSkinTier`: null/undefined — авто (максимальный открытый); число — выбранный игроком, если уже открыт.
export const resolveHeroSkinSuffix = (
  hero: HeroDefinition,
  level = 1,
  selectedSkinTier?: number | null,
): string => {
  const evolutions = hero.evolutions;
  if (!evolutions?.length) return '';

  if (selectedSkinTier != null) {
    if (selectedSkinTier <= 1) return '';
    const match = evolutions.find((evo) => evo.minLevel === selectedSkinTier && level >= evo.minLevel);
    if (match) return match.suffix;
  }

  let best = '';
  for (const evo of evolutions) {
    if (level >= evo.minLevel) best = evo.suffix;
  }
  return best;
};

// Ключ папки спрайтов (и текстуры Phaser): `skeleton-crusader` или `skeleton-crusader/lv15`
export const resolveHeroSkinKey = (
  heroId: string,
  level = 1,
  selectedSkinTier?: number | null,
): string => {
  const hero = getHeroById(heroId);
  const suffix = resolveHeroSkinSuffix(hero, level, selectedSkinTier);
  return suffix ? `${hero.id}/${suffix}` : hero.id;
};

// Лист анимации (`idle` или `walking`) с учётом эволюции/выбранного скина
export const getHeroSheet = (
  hero: HeroDefinition,
  kind: 'idle' | 'walking',
  skinKey?: string,
): HeroSpriteSheet => {
  const folder = skinKey || hero.id;
  if (folder === hero.id) return kind === 'walking' ? hero.walk : hero.idle;
  return sheetFor(folder, kind);
};

// Проверка строки skinKey из события (например, `valkyrie` или `valkyrie/lv15`)
export const isValidHeroSkinKey = (skinKey: string): boolean => {
  const [heroId, suffix, extra] = skinKey.split('/');
  if (!heroId || extra !== undefined) return false;
  const hero = heroesById.get(heroId);
  if (!hero) return false;
  if (suffix === undefined) return true;
  return Boolean(hero.evolutions?.some((evo) => evo.suffix === suffix));
};

const round2 = (value: number): number => Number(value.toFixed(2));

export const canHeroAscend = (hero: Pick<HeroDefinition, 'ascensionMultipliers'>): boolean =>
  Boolean(hero.ascensionMultipliers);

export const normalizeAscension = (value: number | null | undefined): HeroAscension => {
  if (value === 2) return 2;
  if (value === 1) return 1;
  return 0;
};

export const ascensionStars = (ascension: number | null | undefined): string => {
  const tier = normalizeAscension(ascension);
  return tier > 0 ? '★'.repeat(tier) : '';
};

export const formatHeroNameWithAscension = (name: string, ascension?: number | null): string => {
  const stars = ascensionStars(ascension);
  return stars ? `${name} ${stars}` : name;
};

export const nextAscensionCost = (ascension: number): number | null => {
  const current = normalizeAscension(ascension);
  if (current === 0) return HERO_ASCENSION_COSTS[1];
  if (current === 1) return HERO_ASCENSION_COSTS[2];
  return null;
};

// Уровень 1 — базовые статы, каждый следующий добавляет шаг роста. Скорость не растёт.
// Для возвышенных базовых героев (★ / ★★) HP, ATK и DEF умножаются на коэффициент ступени Возвышения.
export const getHeroStats = (id: string, level = 1, ascension = 0): HeroStats => {
  const hero = getHeroById(id);
  const steps = Math.max(0, Math.floor(level) - 1);
  const asc = normalizeAscension(ascension);
  const mult = (asc > 0 && hero.ascensionMultipliers ? hero.ascensionMultipliers[asc - 1] : undefined) ?? 1;
  return {
    health: round2((hero.baseStats.health + hero.growth.health * steps) * mult),
    attack: round2((hero.baseStats.attack + hero.growth.attack * steps) * mult),
    defense: round2((hero.baseStats.defense + hero.growth.defense * steps) * mult),
    speed: hero.baseStats.speed,
  };
};

// Предел каждого стата по каталогу: лучший герой на своём максимальном уровне (с учётом ★★ для базовых). По нему рисуются полоски в карточках
export const getMaxHeroStats = (): HeroStats => {
  const all = HEROES.map((hero) =>
    getHeroStats(hero.id, hero.maxLevel, canHeroAscend(hero) ? HERO_ASCENSION_MAX : 0),
  );
  return {
    health: Math.max(0, ...all.map((stats) => stats.health)),
    attack: Math.max(0, ...all.map((stats) => stats.attack)),
    defense: Math.max(0, ...all.map((stats) => stats.defense)),
    speed: Math.max(0, ...all.map((stats) => stats.speed)),
  };
};
