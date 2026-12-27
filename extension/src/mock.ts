// Локальный dev-мок для вёрстки и проверки интерфейса вне Twitch (только при `import.meta.env.DEV`).
// В прод-сборку `.zip` не попадает: импортируется динамически внутри ветки `if (import.meta.env.DEV)`.
import type {
  ExtAscendHeroResponse,
  ExtBuyFruitResponse,
  ExtBuyHeroResponse,
  ExtCatalogHero,
  ExtCatalogResponse,
  ExtHeroPassiveInfo,
  ExtLocalizedText,
  ExtMeResponse,
  ExtUseHeroResponse,
  ExtUseSkinResponse,
  ExtViewerHero,
} from '../../shared/extension';
import type { ApiResult } from './api';

export type MockMode = 'guest' | 'viewer' | 'newbie';

const EMPTY_TEXT: ExtLocalizedText = { ru: '', en: '', uk: '' };
const EMPTY_TIERS: Record<1 | 2 | 3, ExtLocalizedText> = { 1: EMPTY_TEXT, 2: EMPTY_TEXT, 3: EMPTY_TEXT };

const makePassive = (
  name: ExtLocalizedText,
  short1v1: Record<1 | 2 | 3, ExtLocalizedText>,
  shortRaid: Record<1 | 2 | 3, ExtLocalizedText>,
  shortNonCombat: ExtLocalizedText,
): ExtHeroPassiveInfo => ({
  name,
  combat1v1: EMPTY_TIERS,
  combatRaid: EMPTY_TIERS,
  nonCombat: EMPTY_TEXT,
  short1v1,
  shortRaid,
  shortNonCombat,
});

const MOCK_CATALOG: ExtCatalogResponse = {
  heroes: [
    {
      id: 'assassin',
      name: 'Assassin',
      role: 'fighter',
      access: 'all',
      price: 0,
      maxLevel: 50,
      baseStats: { health: 100, attack: 12, defense: 6, speed: 1.0 },
      growth: { health: 9, attack: 1.2, defense: 0.6 },
      evolutions: [],
      canAscend: true,
      ascensionMultipliers: [1.32, 1.6],
      hasPortrait: true,
    },
    {
      id: 'robber',
      name: 'Robber',
      role: 'tank',
      access: 'all',
      price: 300,
      maxLevel: 50,
      baseStats: { health: 140, attack: 10, defense: 10, speed: 0.8 },
      growth: { health: 14, attack: 1.0, defense: 1.0 },
      evolutions: [],
      canAscend: true,
      ascensionMultipliers: [1.18, 1.34],
      hasPortrait: true,
    },
    {
      id: 'goblin-male',
      name: 'Goblin Male',
      role: 'assassin',
      access: 'all',
      price: 400,
      maxLevel: 50,
      baseStats: { health: 90, attack: 16, defense: 4, speed: 1.2 },
      growth: { health: 8.5, attack: 1.6, defense: 0.4 },
      evolutions: [],
      canAscend: true,
      ascensionMultipliers: [1.18, 1.32],
      hasPortrait: false,
    },
    {
      id: 'goblin-female',
      name: 'Goblin Female',
      role: 'fighter',
      access: 'all',
      price: 600,
      maxLevel: 50,
      baseStats: { health: 105, attack: 14, defense: 6, speed: 1.15 },
      growth: { health: 10, attack: 1.4, defense: 0.6 },
      evolutions: [],
      canAscend: true,
      ascensionMultipliers: [1.16, 1.31],
      hasPortrait: false,
    },
    {
      id: 'thug',
      name: 'Thug',
      role: 'assassin',
      access: 'all',
      price: 800,
      maxLevel: 50,
      baseStats: { health: 80, attack: 18, defense: 3, speed: 1.25 },
      growth: { health: 7, attack: 1.8, defense: 0.3 },
      evolutions: [],
      canAscend: true,
      ascensionMultipliers: [1.14, 1.28],
      hasPortrait: true,
    },
    {
      id: 'chief-goblin',
      name: 'Chief Goblin',
      role: 'tank',
      access: 'all',
      price: 900,
      maxLevel: 50,
      baseStats: { health: 135, attack: 12, defense: 9, speed: 0.9 },
      growth: { health: 13, attack: 1.2, defense: 0.9 },
      evolutions: [],
      canAscend: true,
      ascensionMultipliers: [1.11, 1.28],
      hasPortrait: false,
    },
    {
      id: 'valkyrie',
      name: 'Valkyrie',
      role: 'fighter',
      access: 'all',
      price: 3000,
      maxLevel: 50,
      baseStats: { health: 135, attack: 18, defense: 9, speed: 1.15 },
      growth: { health: 13, attack: 1.8, defense: 0.9 },
      evolutions: [
        { minLevel: 15, suffix: 'lv15' },
        { minLevel: 50, suffix: 'lv50' },
      ],
      canAscend: false,
      hasPortrait: false,
    },
    {
      id: 'forest-ranger',
      name: 'Forest Ranger',
      role: 'ranger',
      access: 'all',
      price: 2000,
      maxLevel: 50,
      baseStats: { health: 100, attack: 19, defense: 5, speed: 1.25 },
      growth: { health: 9.5, attack: 1.9, defense: 0.5 },
      evolutions: [
        { minLevel: 15, suffix: 'lv15' },
        { minLevel: 50, suffix: 'lv50' },
      ],
      canAscend: false,
      hasPortrait: false,
    },
    {
      id: 'seer',
      name: 'Seer',
      role: 'mage',
      access: 'all',
      price: 2000,
      maxLevel: 50,
      baseStats: { health: 110, attack: 18, defense: 7, speed: 1.15 },
      growth: { health: 10.5, attack: 1.8, defense: 0.7 },
      evolutions: [
        { minLevel: 15, suffix: 'lv15' },
        { minLevel: 50, suffix: 'lv50' },
      ],
      canAscend: false,
      hasPortrait: false,
    },
    {
      id: 'fallen-maiden',
      name: 'Fallen Maiden',
      role: 'assassin',
      access: 'sub',
      price: 0,
      maxLevel: 50,
      baseStats: { health: 110, attack: 20, defense: 6, speed: 1.25 },
      growth: { health: 10.5, attack: 2.0, defense: 0.6 },
      evolutions: [],
      canAscend: false,
      hasPortrait: false,
    },
    {
      id: 'fallen-monk',
      name: 'Fallen Monk',
      role: 'fighter',
      access: 'sub',
      price: 0,
      maxLevel: 50,
      baseStats: { health: 135, attack: 17, defense: 10, speed: 1.05 },
      growth: { health: 13, attack: 1.7, defense: 1.0 },
      evolutions: [],
      canAscend: false,
      hasPortrait: false,
    },
    {
      id: 'fallen-king',
      name: 'Fallen King',
      role: 'tank',
      access: 'sub',
      price: 0,
      maxLevel: 50,
      baseStats: { health: 165, attack: 16, defense: 11, speed: 0.9 },
      growth: { health: 16, attack: 1.6, defense: 1.1 },
      evolutions: [],
      canAscend: false,
      hasPortrait: false,
    },
    {
      id: 'goblin',
      name: 'Goblin',
      role: 'assassin',
      access: 'mod',
      price: 0,
      maxLevel: 50,
      baseStats: { health: 105, attack: 19, defense: 6, speed: 1.25 },
      growth: { health: 10, attack: 1.9, defense: 0.6 },
      evolutions: [],
      canAscend: false,
      hasPortrait: false,
    },
  ],
  maxStats: { health: 180, attack: 22, defense: 13, speed: 1.3 },
  fruitPricePerLevel: 25,
  ascensionMinLevel: 50,
  ascensionCosts: { 1: 1500, 2: 2000 },
  rolePassives: {
    tank: makePassive(
      { ru: 'Шипы', en: 'Thorns', uk: 'Шипи' },
      {
        1: { ru: 'Возврат 12% урона', en: 'Reflect 12% DMG', uk: 'Повертає 12% шкоди' },
        2: { ru: 'Возврат 16% урона', en: 'Reflect 16% DMG', uk: 'Повертає 16% шкоди' },
        3: { ru: 'Возврат 20% урона', en: 'Reflect 20% DMG', uk: 'Повертає 20% шкоди' },
      },
      {
        1: { ru: 'Щит рейду', en: 'Raid guard', uk: 'Щит рейду' },
        2: { ru: 'Щит рейду II', en: 'Raid guard II', uk: 'Щит рейду II' },
        3: { ru: 'Щит рейду III', en: 'Raid guard III', uk: 'Щит рейду III' },
      },
      { ru: '+бонус защиты', en: '+defense perk', uk: '+бонус захисту' },
    ),
    assassin: makePassive(
      { ru: 'Крит', en: 'Crit', uk: 'Крит' },
      {
        1: { ru: '15% шанс крита', en: '15% crit chance', uk: '15% шанс криту' },
        2: { ru: '20% шанс крита', en: '20% crit chance', uk: '20% шанс криту' },
        3: { ru: '25% шанс крита', en: '25% crit chance', uk: '25% шанс криту' },
      },
      {
        1: { ru: 'Удар в спину', en: 'Backstab', uk: 'Удар у спину' },
        2: { ru: 'Удар в спину II', en: 'Backstab II', uk: 'Удар у спину II' },
        3: { ru: 'Удар в спину III', en: 'Backstab III', uk: 'Удар у спину III' },
      },
      { ru: '+шанс добычи', en: '+loot perk', uk: '+шанс здобичі' },
    ),
    fighter: makePassive(
      { ru: 'Ярость', en: 'Fury', uk: 'Лють' },
      {
        1: { ru: 'До +20% ярости', en: 'Up to +20% fury', uk: 'До +20% люті' },
        2: { ru: 'До +28% ярости', en: 'Up to +28% fury', uk: 'До +28% люті' },
        3: { ru: 'До +35% ярости', en: 'Up to +35% fury', uk: 'До +35% люті' },
      },
      {
        1: { ru: 'Боевой раж', en: 'Battle rage', uk: 'Бойовий раж' },
        2: { ru: 'Боевой раж II', en: 'Battle rage II', uk: 'Бойовий раж II' },
        3: { ru: 'Боевой раж III', en: 'Battle rage III', uk: 'Бойовий раж III' },
      },
      { ru: '+бонус XP', en: '+XP perk', uk: '+бонус XP' },
    ),
    mage: makePassive(
      { ru: 'Чары', en: 'Arcane', uk: 'Чари' },
      {
        1: { ru: 'Пробивание брони', en: 'Armor pierce', uk: 'Пробивання броні' },
        2: { ru: 'Пробивание II', en: 'Armor pierce II', uk: 'Пробивання II' },
        3: { ru: 'Пробивание III', en: 'Armor pierce III', uk: 'Пробивання III' },
      },
      {
        1: { ru: 'Ослабление босса', en: 'Boss hex', uk: 'Ослаблення боса' },
        2: { ru: 'Ослабление II', en: 'Boss hex II', uk: 'Ослаблення II' },
        3: { ru: 'Ослабление III', en: 'Boss hex III', uk: 'Ослабление III' },
      },
      { ru: '+бонус рулетки', en: '+spin perk', uk: '+бонус рулетки' },
    ),
    ranger: makePassive(
      { ru: 'Меткость', en: 'Focus', uk: 'Влучність' },
      {
        1: { ru: 'Первый выстрел', en: 'Opening shot', uk: 'Перший постріл' },
        2: { ru: 'Первый выстрел II', en: 'Opening shot II', uk: 'Перший постріл II' },
        3: { ru: 'Первый выстрел III', en: 'Opening shot III', uk: 'Перший постріл III' },
      },
      {
        1: { ru: 'Залп', en: 'Volley', uk: 'Залп' },
        2: { ru: 'Залп II', en: 'Volley II', uk: 'Залп II' },
        3: { ru: 'Залп III', en: 'Volley III', uk: 'Залп III' },
      },
      { ru: '+бонус рыбалки', en: '+fishing perk', uk: '+бонус риболовлі' },
    ),
  },
  siteUrl: 'https://fox-sphere.duckdns.org',
};

const computeXpToNext = (level: number, maxLevel: number): number =>
  level >= maxLevel ? 0 : 50 * level;

const computePassiveTier = (
  def: Pick<ExtCatalogHero, 'evolutions' | 'access'>,
  level: number,
  ascension: 0 | 1 | 2,
): 1 | 2 | 3 => {
  if (def.evolutions.length) {
    const unlocked = def.evolutions.filter((evo) => level >= evo.minLevel).length;
    if (unlocked >= 2) return 3;
    if (unlocked === 1) return 2;
    return 1;
  }
  if (def.access !== 'all') {
    if (level >= 50) return 3;
    if (level >= 15) return 2;
    return 1;
  }
  if (ascension >= 2) return 3;
  if (ascension >= 1) return 2;
  return 1;
};

function computeStats(heroId: string, level: number, ascension: 0 | 1 | 2) {
  const def = MOCK_CATALOG.heroes.find((h) => h.id === heroId) ?? MOCK_CATALOG.heroes[0]!;
  const steps = Math.max(0, level - 1);
  const mult = ascension > 0 && def.ascensionMultipliers ? def.ascensionMultipliers[ascension - 1] : 1;
  return {
    health: Math.round((def.baseStats.health + def.growth.health * steps) * mult * 10) / 10,
    attack: Math.round((def.baseStats.attack + def.growth.attack * steps) * mult * 10) / 10,
    defense: Math.round((def.baseStats.defense + def.growth.defense * steps) * mult * 10) / 10,
    speed: def.baseStats.speed,
  };
}

function makeViewerState(): ExtMeResponse {
  const heroes: ExtViewerHero[] = [
    {
      heroId: 'assassin',
      name: 'Assassin',
      role: 'fighter',
      access: 'all',
      level: 50,
      maxLevel: 50,
      xp: 0,
      xpToNext: 0,
      isActive: false,
      skinTier: null,
      skin: 'assassin',
      unlockedSkinTiers: [1],
      ascension: 1,
      canAscend: true,
      nextAscensionPrice: 2000,
      fruitPrice: null,
      towerFloor: 64,
      stats: computeStats('assassin', 50, 1),
      passiveTier: 2,
      accessible: true,
    },
    {
      heroId: 'valkyrie',
      name: 'Valkyrie',
      role: 'fighter',
      access: 'all',
      level: 28,
      maxLevel: 50,
      xp: 190,
      xpToNext: 420,
      isActive: true,
      skinTier: null,
      skin: 'valkyrie/lv15',
      unlockedSkinTiers: [1, 15],
      ascension: 0,
      canAscend: false,
      nextAscensionPrice: null,
      fruitPrice: 28 * 25,
      towerFloor: 42,
      stats: computeStats('valkyrie', 28, 0),
      passiveTier: 2,
      accessible: true,
    },
    {
      heroId: 'robber',
      name: 'Robber',
      role: 'tank',
      access: 'all',
      level: 12,
      maxLevel: 50,
      xp: 40,
      xpToNext: 180,
      isActive: false,
      skinTier: null,
      skin: 'robber',
      unlockedSkinTiers: [1],
      ascension: 0,
      canAscend: true,
      nextAscensionPrice: 1500,
      fruitPrice: 12 * 25,
      towerFloor: 18,
      stats: computeStats('robber', 12, 0),
      passiveTier: 1,
      accessible: true,
    },
    {
      heroId: 'fallen-king',
      name: 'Fallen King',
      role: 'tank',
      access: 'sub',
      level: 9,
      maxLevel: 50,
      xp: 20,
      xpToNext: 130,
      isActive: false,
      skinTier: null,
      skin: 'fallen-king',
      unlockedSkinTiers: [1],
      ascension: 0,
      canAscend: false,
      nextAscensionPrice: null,
      fruitPrice: 9 * 25,
      towerFloor: 9,
      stats: computeStats('fallen-king', 9, 0),
      passiveTier: 1,
      accessible: false,
    },
  ];

  return {
    registered: true,
    viewer: {
      username: 'LuckyViewer',
      avatar: '',
      coins: 2450,
      lvl: 24,
      xp: 3120,
      xpStart: 2600,
      xpNext: 3800,
      rank: {
        title: 'FIGHTER',
        gradient: 'linear-gradient(to right, #475569, #D1D5DB, #E2E8F0)',
        tier: 3,
        iconTier: 3,
      },
      isBroadcaster: false,
      isSubscriber: true,
      isMod: false,
      isFounder: true,
      isVip: true,
      activeHeroId: 'valkyrie',
      activeHeroSkin: 'valkyrie/lv15',
      heroes,
      ownedHeroIds: ['assassin', 'valkyrie', 'robber', 'fallen-king'],
      stats: {
        towerBest: 64,
        duelWins: 18,
        duelLosses: 7,
        botWins: 12,
        botBestStreak: 5,
        bossFights: 9,
        bossWins: 6,
        spinsCount: 142,
        bestStreak: 15,
      },
      achievements: {
        earnedCount: 15,
        totalCount: 24,
        top: [
          { category: 'tower-floor', title: 'Tower', level: 4, rarity: 4, value: 78 },
          { category: 'jackpot', title: 'Jackpot', level: 1, rarity: 1, value: 1 },
          { category: 'duel-wins', title: 'Duel wins', level: 3, rarity: 3, value: 14 },
          { category: 'watch-streak', title: 'Watch streak', level: 5, rarity: 3, value: 15 },
        ],
        items: [
          { id: 'jackpot', title: 'Jackpot', unit: 'jackpots', level: 5, maxLevel: 5, rarity: 5, value: 7, next: null, squad: false, nextReq: null, artKey: null },
          { id: 'prize1000', title: 'Prize 1000', unit: 'wins of 1000', level: 2, maxLevel: 5, rarity: 2, value: 4, next: 5, squad: false, nextReq: null, artKey: null },
          { id: 'prize500', title: 'Prize 500', unit: 'wins of 500', level: 3, maxLevel: 5, rarity: 3, value: 18, next: 30, squad: false, nextReq: null, artKey: null },
          { id: 'watch-streak', title: 'Watch streak', unit: 'streams in a row', level: 5, maxLevel: 11, rarity: 3, value: 15, next: 20, squad: false, nextReq: null, artKey: 'watch-streak/streak-15' },
          { id: 'golden-beer', title: 'Golden beer', unit: 'golden beers', level: 2, maxLevel: 5, rarity: 2, value: 3, next: 4, squad: false, nextReq: null, artKey: 'pivo/tier-2' },
          { id: 'spins', title: 'Roulette spins', unit: 'spins', level: 1, maxLevel: 5, rarity: 1, value: 142, next: 150, squad: false, nextReq: null, artKey: null },
          { id: 'tower-floor', title: 'Tower', unit: 'floors', level: 4, maxLevel: 5, rarity: 4, value: 78, next: 100, squad: false, nextReq: null, artKey: null },
          { id: 'tower-boss', title: 'Boss hunter', unit: 'bosses', level: 3, maxLevel: 5, rarity: 3, value: 11, next: 15, squad: false, nextReq: null, artKey: null },
          { id: 'hero-level', title: 'Hero level', unit: 'hero level', level: 4, maxLevel: 5, rarity: 4, value: 35, next: 50, squad: false, nextReq: null, artKey: null },
          { id: 'tower-squad', title: 'Tower squad', unit: 'squad level', level: 2, maxLevel: 5, rarity: 2, value: 2, next: 3, squad: true, nextReq: { heroes: 3, floor: 20 }, artKey: null },
          { id: 'tower-helps', title: 'Helper', unit: 'boss party assists', level: 1, maxLevel: 5, rarity: 1, value: 2, next: 3, squad: false, nextReq: null, artKey: null },
          { id: 'duel-wins', title: 'Duel wins', unit: 'wins over viewers', level: 3, maxLevel: 5, rarity: 3, value: 14, next: 25, squad: false, nextReq: null, artKey: null },
          { id: 'bot-wins', title: 'Bot slayer', unit: 'wins over the bot', level: 2, maxLevel: 5, rarity: 2, value: 9, next: 10, squad: false, nextReq: null, artKey: null },
          { id: 'bot-streak', title: 'Bot streak', unit: 'wins in a row', level: 0, maxLevel: 5, rarity: 1, value: 2, next: 3, squad: false, nextReq: null, artKey: null },
          { id: 'duel-stronger', title: 'Giant slayer', unit: 'wins over a higher level', level: 0, maxLevel: 5, rarity: 1, value: 0, next: 1, squad: false, nextReq: null, artKey: null },
          { id: 'duels-played', title: 'Duelist', unit: 'duels played', level: 3, maxLevel: 5, rarity: 3, value: 29, next: 50, squad: false, nextReq: null, artKey: null },
          { id: 'boss-fights', title: 'Boss fighter', unit: 'raid boss fights', level: 2, maxLevel: 5, rarity: 2, value: 11, next: 15, squad: false, nextReq: null, artKey: null },
          { id: 'boss-wins', title: 'Boss slayer', unit: 'raid boss victories', level: 1, maxLevel: 4, rarity: 2, value: 4, next: 5, squad: false, nextReq: null, artKey: null },
          { id: 'boss-first', title: 'First blood', unit: 'times first to join', level: 0, maxLevel: 3, rarity: 2, value: 0, next: 1, squad: false, nextReq: null, artKey: null },
          { id: 'boss-last-hit', title: 'Last hit', unit: 'bosses finished off', level: 0, maxLevel: 4, rarity: 2, value: 0, next: 1, squad: false, nextReq: null, artKey: null },
          { id: 'boss-mvp', title: 'Boss MVP', unit: 'times most damage', level: 0, maxLevel: 4, rarity: 2, value: 0, next: 1, squad: false, nextReq: null, artKey: null },
          { id: 'boss-summoner', title: 'Summoner', unit: 'bosses summoned with points', level: 0, maxLevel: 3, rarity: 2, value: 0, next: 1, squad: false, nextReq: null, artKey: null },
          { id: 'boss-crit', title: 'Crit master', unit: 'critical hits on bosses', level: 0, maxLevel: 4, rarity: 2, value: 6, next: 10, squad: false, nextReq: null, artKey: null },
          { id: 'boss-squad', title: 'Small squad', unit: 'wins with 2-3 fighters', level: 0, maxLevel: 2, rarity: 3, value: 0, next: 1, squad: false, nextReq: null, artKey: null },
        ],
      },
    },
  };
}

let state: ExtMeResponse = makeViewerState();

const delay = () => new Promise((r) => setTimeout(r, 180));

export async function mockFetchCatalog(): Promise<ApiResult<ExtCatalogResponse>> {
  await delay();
  return { ok: true, status: 200, data: structuredClone(MOCK_CATALOG) };
}

export async function mockFetchMe(mode: MockMode): Promise<ApiResult<ExtMeResponse>> {
  await delay();
  if (mode === 'guest') {
    return {
      ok: false,
      status: 401,
      error: { code: 'ID_SHARE_REQUIRED', message: 'Share your Twitch ID.' },
    };
  }
  if (mode === 'newbie') {
    return { ok: true, status: 200, data: { registered: false, viewer: null } };
  }
  return { ok: true, status: 200, data: structuredClone(state) };
}

export async function mockBuyHero(heroId: string): Promise<ApiResult<ExtBuyHeroResponse>> {
  await delay();
  const viewer = state.viewer!;
  const def = MOCK_CATALOG.heroes.find((h) => h.id === heroId);
  if (!def) return { ok: false, status: 404, error: { code: 'UNKNOWN_HERO', message: 'Unknown hero.' } };
  if (viewer.ownedHeroIds.includes(heroId)) {
    return { ok: false, status: 409, error: { code: 'ALREADY_OWNED', message: 'Already owned.' } };
  }
  if (viewer.coins < def.price) {
    return {
      ok: false,
      status: 400,
      error: {
        code: 'INSUFFICIENT_FUNDS',
        message: 'Not enough coins.',
        details: { coins: viewer.coins, price: def.price, shortfall: def.price - viewer.coins },
      },
    };
  }
  viewer.coins -= def.price;
  viewer.ownedHeroIds.push(heroId);
  viewer.heroes.push({
    heroId,
    name: def.name,
    role: def.role,
    access: def.access,
    level: 1,
    maxLevel: def.maxLevel,
    xp: 0,
    xpToNext: computeXpToNext(1, def.maxLevel),
    isActive: false,
    skinTier: null,
    skin: heroId,
    unlockedSkinTiers: [1],
    ascension: 0,
    canAscend: def.canAscend,
    nextAscensionPrice: def.canAscend ? 1500 : null,
    fruitPrice: 25,
    towerFloor: 0,
    stats: computeStats(heroId, 1, 0),
    passiveTier: computePassiveTier(def, 1, 0),
    accessible: true,
  });
  return { ok: true, status: 200, data: { ok: true, heroId, price: def.price, coinsAfter: viewer.coins } };
}

export async function mockBuyFruit(heroId?: string): Promise<ApiResult<ExtBuyFruitResponse>> {
  await delay();
  const viewer = state.viewer!;
  const targetId = heroId ?? viewer.activeHeroId;
  const hero = viewer.heroes.find((h) => h.heroId === targetId);
  if (!hero) return { ok: false, status: 404, error: { code: 'NOT_OWNED', message: 'Not owned.' } };
  if (hero.level >= hero.maxLevel || hero.fruitPrice === null) {
    return { ok: false, status: 400, error: { code: 'MAX_LEVEL', message: 'Max level.' } };
  }
  if (viewer.coins < hero.fruitPrice) {
    return {
      ok: false,
      status: 400,
      error: {
        code: 'INSUFFICIENT_FUNDS',
        message: 'Not enough coins.',
        details: { shortfall: hero.fruitPrice - viewer.coins },
      },
    };
  }
  const price = hero.fruitPrice;
  const def = MOCK_CATALOG.heroes.find((h) => h.id === hero.heroId)!;
  viewer.coins -= price;
  hero.level += 1;
  hero.xp = 0;
  hero.xpToNext = computeXpToNext(hero.level, hero.maxLevel);
  hero.fruitPrice = hero.level >= hero.maxLevel ? null : hero.level * 25;
  hero.stats = computeStats(hero.heroId, hero.level, hero.ascension);
  hero.passiveTier = computePassiveTier(def, hero.level, hero.ascension);
  if (def.evolutions.some((e) => e.minLevel === hero.level)) {
    hero.unlockedSkinTiers = [...hero.unlockedSkinTiers, hero.level];
    if (hero.skinTier === null) {
      const evo = def.evolutions.find((e) => e.minLevel === hero.level)!;
      hero.skin = `${hero.heroId}/${evo.suffix}`;
      if (hero.isActive) viewer.activeHeroSkin = hero.skin;
    }
  }
  return {
    ok: true,
    status: 200,
    data: { ok: true, heroId: hero.heroId, level: hero.level, price, coinsAfter: viewer.coins, skin: hero.skin },
  };
}

export async function mockUseHero(heroId: string): Promise<ApiResult<ExtUseHeroResponse>> {
  await delay();
  const viewer = state.viewer!;
  const hero = viewer.heroes.find((h) => h.heroId === heroId);
  if (!hero) return { ok: false, status: 404, error: { code: 'NOT_OWNED', message: 'Not owned.' } };
  if (!hero.accessible) return { ok: false, status: 403, error: { code: 'ACCESS_DENIED', message: 'Locked.' } };
  for (const h of viewer.heroes) h.isActive = h.heroId === heroId;
  viewer.activeHeroId = heroId;
  viewer.activeHeroSkin = hero.skin;
  return { ok: true, status: 200, data: { ok: true, heroId, skin: hero.skin } };
}

export async function mockUseSkin(skinTier: number | null, heroId?: string): Promise<ApiResult<ExtUseSkinResponse>> {
  await delay();
  const viewer = state.viewer!;
  const targetId = heroId ?? viewer.activeHeroId;
  const hero = viewer.heroes.find((h) => h.heroId === targetId);
  if (!hero) return { ok: false, status: 404, error: { code: 'NOT_OWNED', message: 'Not owned.' } };
  const def = MOCK_CATALOG.heroes.find((h) => h.id === hero.heroId)!;
  let skin = hero.heroId;
  if (skinTier === null) {
    const unlocked = def.evolutions.filter((e) => hero.level >= e.minLevel);
    if (unlocked.length) skin = `${hero.heroId}/${unlocked[unlocked.length - 1]!.suffix}`;
  } else if (skinTier > 1) {
    const evo = def.evolutions.find((e) => e.minLevel === skinTier);
    if (evo) skin = `${hero.heroId}/${evo.suffix}`;
  }
  hero.skinTier = skinTier;
  hero.skin = skin;
  if (hero.isActive) viewer.activeHeroSkin = skin;
  return { ok: true, status: 200, data: { ok: true, heroId: hero.heroId, skin, skinTier } };
}

export async function mockAscendHero(heroId?: string): Promise<ApiResult<ExtAscendHeroResponse>> {
  await delay();
  const viewer = state.viewer!;
  const targetId = heroId ?? viewer.activeHeroId;
  const hero = viewer.heroes.find((h) => h.heroId === targetId);
  if (!hero || !hero.canAscend || hero.nextAscensionPrice === null) {
    return { ok: false, status: 400, error: { code: 'ASCEND_NOT_ELIGIBLE', message: 'Not eligible.' } };
  }
  if (hero.level < 50) {
    return { ok: false, status: 400, error: { code: 'ASCEND_NEED_LEVEL', message: 'Need Lv 50.', details: { needLevel: 50 } } };
  }
  const price = hero.nextAscensionPrice;
  if (viewer.coins < price) {
    return {
      ok: false,
      status: 400,
      error: { code: 'INSUFFICIENT_FUNDS', message: 'Not enough coins.', details: { shortfall: price - viewer.coins } },
    };
  }
  const nextTier = (hero.ascension + 1) as 1 | 2;
  const def = MOCK_CATALOG.heroes.find((h) => h.id === hero.heroId)!;
  viewer.coins -= price;
  hero.ascension = nextTier;
  hero.nextAscensionPrice = nextTier === 1 ? 2000 : null;
  hero.stats = computeStats(hero.heroId, hero.level, hero.ascension);
  hero.passiveTier = computePassiveTier(def, hero.level, hero.ascension);
  return {
    ok: true,
    status: 200,
    data: { ok: true, heroId: hero.heroId, ascension: nextTier, price, coinsAfter: viewer.coins },
  };
}

export function resetMockState(): void {
  state = makeViewerState();
}
