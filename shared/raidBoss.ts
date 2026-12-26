// Рейд-босс: общий босс на оверлее, с которым дерутся герои зрителей. Чистые функции без базы и сети:
// бот считает по ним HP, весь бой и выплаты, оверлей только проигрывает присланные удары.
// Числа - первая версия, подбираются на живом канале (см. docs/ROADMAP.md).
import { BOSSES, type BossDefinition } from './bosses';
import { getHeroById, getHeroStats } from './heroes';
import {
  calcTankRaidAura,
  getPassiveTier,
  PASSIVE_COMBAT_RAID,
  tierIndex,
  type PassiveProcKind,
} from './passives';
import type { SiteLocale } from './siteLocale';

export const RAID_BOSS_CONFIG = {
  // Сколько босс ждёт тех, кто напишет команду, и сколько длится сам бой
  JOIN_WINDOW_MS: 60_000,
  FIGHT_MS: 90_000,
  // Рейд меньше этого числа зрителей босса не вызывает (одиночка не должен запускать его сам)
  MIN_RAID_VIEWERS: 2,
  // Меньше вступивших - босс «не просыпается»
  MIN_PARTICIPANTS: 2,
  // Нагрузка на босса: HP = ожидаемый базовый урон всех героев за FIGHT_MS * (HP_FLOOR + HP_SQUAD / N).
  // Классовые пассивки HP босса не раздувают; HP_FLOOR 0.72 / HP_SQUAD 0.96 компенсируют их базовую прибавку,
  // чтобы с авто-баффом «Малый отряд» дуэт побеждал ~55–70% боёв, а большой отряд бил босса не слишком быстро
  HP_FLOOR: 0.72,
  HP_SQUAD: 0.96,
  // Сила босса: у каждого вызова своя, от POWER_MIN до POWER_MAX (множитель HP). Зрители её не видят:
  // один и тот же отряд то выигрывает легко, то на последних секундах, то проигрывает
  POWER_MIN: 0.9,
  POWER_MAX: 1.15,
  // Разброс урона удара, как в башне, и крит (удар сильнее, число на оверлее золотое)
  DAMAGE_SPREAD: 0.1,
  CRIT_CHANCE: 0.1,
  CRIT_MULTIPLIER: 2,
  // Сколько героев рисуем по отдельности; остальные идут в «толпу» одним числом
  SHOWN_HEROES: 12,
  // Удары уходят на оверлей пачками за этот отрезок времени
  BATCH_MS: 1000,
  // Сколько держится итог на экране, прежде чем бот напишет в чат и покажет повышения уровней
  END_SHOW_MS: 8000,
  // Банк монет: фиксированный, не зависит от того, кто как бил
  POT_BASE: 150,
  POT_PER_PLAYER: 70,
  POT_CAP: 2500,
  // При победе: доля банка поровну, остальное по нанесённому урону
  EQUAL_SHARE: 0.7,
  // При поражении: доля банка, поровну всем
  DEFEAT_SHARE: 0.25,
  // Опыт зрителя (аккаунт) и героя, которым бил; последний удар даёт зрителю ещё
  VIEWER_XP_WIN: 20,
  VIEWER_XP_LOSS: 10,
  LAST_HIT_XP: 15,
  HERO_XP_WIN: 30,
  HERO_XP_LOSS: 10,
  // Награда за баллы канала, которой зритель вызывает босса; не набралось бойцов - баллы возвращаются
  POINTS_COST: 5000,
  // Босс «раз за стрим»: через столько эфира, если за него ещё никто не вызывал
  TIMER_AFTER_MS: 60 * 60 * 1000,
  // Проверка из админки: сколько придуманных бойцов можно выставить
  TEST_FIGHTERS_MIN: 2,
  TEST_FIGHTERS_MAX: 300,
  // Алерты ачивок после боя: не больше стольких самых редких, с паузой между ними
  ACHIEVEMENT_ALERTS: 2,
  ACHIEVEMENT_GAP_MS: 4000,
  // Алерты повышений уровня после боя (герой и аккаунт по отдельности): не заваливаем очередь на большом рейде
  LEVEL_UP_ALERTS: 2,
  // Победа отрядом не больше этого числа бойцов - ачивка «малый отряд»
  SMALL_SQUAD: 3,
} as const;

export type RaidBossSourceKind = 'raid' | 'admin' | 'points' | 'timer';

export type RaidBossModifierId = 'none' | 'festive' | 'crit-storm' | 'haste' | 'bounty';

export type RaidBossModifierEffects = {
  attack?: number;
  speed?: number;
  critChanceBonus?: number;
  bossHp?: number;
  pot?: number;
};

export type RaidBossModifier = {
  id: RaidBossModifierId;
  title: Record<SiteLocale, string>;
  description: Record<SiteLocale, string>;
  shortEffect: Record<SiteLocale, string>;
  effects: RaidBossModifierEffects;
};

// Автоматический бафф малого отряда (2–3 бойца): делает дуэт и трио честнее, не ломая баланс на больших рейдах
export const RAID_BOSS_SMALL_SQUAD_BUFF = {
  id: 'small-squad' as const,
  title: { ru: 'Малый отряд', en: 'Small Squad', uk: 'Малий загін' } satisfies Record<SiteLocale, string>,
  description: {
    ru: '+15% к урону героев (2–3 бойца)',
    en: '+15% hero damage (2–3 fighters)',
    uk: '+15% до шкоди героїв (2–3 бійці)',
  } satisfies Record<SiteLocale, string>,
  shortEffect: { ru: '+15% урона', en: '+15% DMG', uk: '+15% шкоди' } satisfies Record<SiteLocale, string>,
  attack: 1.15,
} as const;

// Ручные модификаторы рейд-босса (выбираются в админке и действуют на бои, пока не переключены обратно)
export const RAID_BOSS_MODIFIERS: readonly RaidBossModifier[] = [
  {
    id: 'none',
    title: { ru: 'Обычный', en: 'Standard', uk: 'Звичайний' },
    description: {
      ru: 'Без дополнительных модификаторов',
      en: 'No extra modifiers',
      uk: 'Без додаткових модифікаторів',
    },
    shortEffect: { ru: '', en: '', uk: '' },
    effects: {},
  },
  {
    id: 'festive',
    title: { ru: 'Праздничный', en: 'Festive', uk: 'Святковий' },
    description: {
      ru: '+10% к урону героев и +30% к банку монет',
      en: '+10% hero damage and +30% coin pot',
      uk: '+10% до шкоди героїв і +30% до банку монет',
    },
    shortEffect: { ru: '+10% урона · +30% банк', en: '+10% DMG · +30% pot', uk: '+10% шкоди · +30% банк' },
    effects: { attack: 1.1, pot: 1.3 },
  },
  {
    id: 'crit-storm',
    title: { ru: 'Крит-шторм', en: 'Crit Storm', uk: 'Крит-шторм' },
    description: {
      ru: '+15% к шансу крита героев',
      en: '+15% hero crit chance',
      uk: '+15% до шансу криту героїв',
    },
    shortEffect: { ru: '+15% крит', en: '+15% crit', uk: '+15% крит' },
    effects: { critChanceBonus: 0.15 },
  },
  {
    id: 'haste',
    title: { ru: 'Спешка', en: 'Haste', uk: 'Поспіх' },
    description: {
      ru: '+15% к скорости ударов героев',
      en: '+15% hero attack speed',
      uk: '+15% до швидкості ударів героїв',
    },
    shortEffect: { ru: '+15% скорость', en: '+15% speed', uk: '+15% швидкість' },
    effects: { speed: 1.15 },
  },
  {
    id: 'bounty',
    title: { ru: 'Щедрый трофей', en: 'Rich Bounty', uk: 'Щедра здобич' },
    description: {
      ru: '+50% к банку монет, но +10% к HP босса',
      en: '+50% coin pot, but +10% boss HP',
      uk: '+50% до банку монет, але +10% до HP боса',
    },
    shortEffect: { ru: '+50% банк · +10% HP', en: '+50% pot · +10% HP', uk: '+50% банк · +10% HP' },
    effects: { pot: 1.5, bossHp: 1.1 },
  },
];

export const isRaidBossModifierId = (value: unknown): value is RaidBossModifierId =>
  typeof value === 'string' && RAID_BOSS_MODIFIERS.some((item) => item.id === value);

export const getRaidBossModifier = (id: string | null | undefined): RaidBossModifier =>
  RAID_BOSS_MODIFIERS.find((item) => item.id === id) ?? RAID_BOSS_MODIFIERS[0]!;

export const isSmallSquadCount = (count: number): boolean =>
  count >= RAID_BOSS_CONFIG.MIN_PARTICIPANTS && count <= RAID_BOSS_CONFIG.SMALL_SQUAD;

export type ResolvedRaidBossEffects = {
  smallSquad: boolean;
  modifier: RaidBossModifier;
  attack: number;
  speed: number;
  critChance: number;
  critMultiplier: number;
  bossHp: number;
  pot: number;
};

export const resolveRaidBossEffects = (
  count: number,
  modifierId: RaidBossModifierId = 'none',
): ResolvedRaidBossEffects => {
  const smallSquad = isSmallSquadCount(count);
  const modifier = getRaidBossModifier(modifierId);
  return {
    smallSquad,
    modifier,
    attack: (smallSquad ? RAID_BOSS_SMALL_SQUAD_BUFF.attack : 1) * (modifier.effects.attack ?? 1),
    speed: modifier.effects.speed ?? 1,
    critChance: Math.min(1, RAID_BOSS_CONFIG.CRIT_CHANCE + (modifier.effects.critChanceBonus ?? 0)),
    critMultiplier: RAID_BOSS_CONFIG.CRIT_MULTIPLIER,
    bossHp: modifier.effects.bossHp ?? 1,
    pot: modifier.effects.pot ?? 1,
  };
};

export type RaidBossFighter = {
  // Любой стабильный ключ зрителя (бот кладёт twitchId)
  id: string;
  heroId: string;
  // Уровень и возвышение настоящего героя зрителя: влияют только на ступень пассивки (I / II / III), не на базовые статы
  level?: number;
  ascension?: number;
};

// В бою все герои первого уровня со своими базовыми статами: уровень настоящего героя в бой не идёт
export const fighterStats = (heroId: string): { attack: number; speed: number } => {
  const stats = getHeroStats(heroId, 1);
  return { attack: stats.attack, speed: stats.speed };
};

// Урон в секунду без критов и разброса. Защиту у босса считаем нулевой, чтобы она не била по одним героям
export const fighterDps = (heroId: string): number => {
  const { attack, speed } = fighterStats(heroId);
  return attack * speed;
};

// Среднее, во сколько раз крит повышает урон удара
const critMean = 1 + RAID_BOSS_CONFIG.CRIT_CHANCE * (RAID_BOSS_CONFIG.CRIT_MULTIPLIER - 1);

// Во сколько раз HP босса больше того, что нанесёт отряд из N героев за весь бой в среднем
export const raidBossLoad = (count: number): number =>
  RAID_BOSS_CONFIG.HP_FLOOR + RAID_BOSS_CONFIG.HP_SQUAD / Math.max(1, count);

// Сила нового босса: бросается один раз при вызове
export const rollRaidBossPower = (rng: () => number = Math.random): number =>
  RAID_BOSS_CONFIG.POWER_MIN + rng() * (RAID_BOSS_CONFIG.POWER_MAX - RAID_BOSS_CONFIG.POWER_MIN);

export const raidBossMaxHp = (
  fighters: readonly RaidBossFighter[],
  power = 1,
  modifierId: RaidBossModifierId = 'none',
): number => {
  if (fighters.length === 0) return 0;
  const dps = fighters.reduce((sum, fighter) => sum + fighterDps(fighter.heroId), 0);
  const seconds = RAID_BOSS_CONFIG.FIGHT_MS / 1000;
  const bossHpMult = getRaidBossModifier(modifierId).effects.bossHp ?? 1;
  return Math.max(1, Math.round(dps * seconds * critMean * raidBossLoad(fighters.length) * power * bossHpMult));
};

export const pickRaidBoss = (rng: () => number = Math.random): BossDefinition => {
  const boss = BOSSES[Math.floor(rng() * BOSSES.length)] ?? BOSSES[0];
  if (!boss) throw new Error('В каталоге нет боссов');
  return boss;
};

export type RaidBossHit = {
  // Мс от начала боя
  t: number;
  // Индекс бойца в списке участников
  fighter: number;
  damage: number;
  crit: boolean;
  // Прок классовой пассивки на этом ударе (если сработал)
  proc?: PassiveProcKind;
  // HP босса после удара
  bossHp: number;
};

export type RaidBossFighterStats = { hits: number; damage: number; crits: number };

export type RaidBossFight = {
  won: boolean;
  maxHp: number;
  // Когда бой кончился: на последнем ударе или по таймеру
  durationMs: number;
  hits: RaidBossHit[];
  stats: RaidBossFighterStats[];
  // Суммарная аура урона от танков в отряде (0..0.15)
  tankAura: number;
  // Индексы бойцов; null, если ударов не было
  firstHit: number | null;
  lastHit: number | null;
  // Больше всех урона (при равенстве - тот, кто вступил раньше)
  mvp: number | null;
};

// Весь бой заранее. Каждый герой бьёт со своей скоростью (speed - ударов в секунду); начало у всех
// сдвинуто, чтобы удары не шли залпом. Бой кончается, когда у босса не осталось HP или вышло время
export const simulateRaidBoss = (
  fighters: readonly RaidBossFighter[],
  rng: () => number = Math.random,
  power = 1,
  modifierId: RaidBossModifierId = 'none',
): RaidBossFight => {
  const effects = resolveRaidBossEffects(fighters.length, modifierId);
  const tankAura = calcTankRaidAura(fighters);
  const maxHp = raidBossMaxHp(fighters, power, modifierId);
  const { FIGHT_MS, DAMAGE_SPREAD } = RAID_BOSS_CONFIG;

  const fighterMeta = fighters.map((fighter) => {
    const def = getHeroById(fighter.heroId);
    return { role: def.role, tier: getPassiveTier(def, fighter.level ?? 1, fighter.ascension ?? 0) };
  });

  const schedule: { t: number; fighter: number; attack: number }[] = [];
  fighters.forEach((fighter, index) => {
    const { attack, speed } = fighterStats(fighter.heroId);
    const interval = 1000 / (speed * effects.speed);
    // Золотое сечение разводит начало ударов равномерно, и без rng: бой воспроизводим
    const offset = interval * ((index * 0.618034) % 1);
    const boostedAttack = attack * effects.attack * (1 + tankAura);
    for (let t = offset; t <= FIGHT_MS; t += interval) schedule.push({ t: Math.round(t), fighter: index, attack: boostedAttack });
  });
  schedule.sort((a, b) => a.t - b.t || a.fighter - b.fighter);

  const stats: RaidBossFighterStats[] = fighters.map(() => ({ hits: 0, damage: 0, crits: 0 }));
  const hitCounts: number[] = fighters.map(() => 0);
  const hits: RaidBossHit[] = [];
  let hp = maxHp;

  const recordHit = (t: number, fighterIndex: number, damage: number, crit: boolean, proc?: PassiveProcKind): void => {
    hp = Math.max(0, hp - damage);
    hits.push({ t, fighter: fighterIndex, damage, crit, ...(proc ? { proc } : {}), bossHp: hp });
    const own = stats[fighterIndex];
    if (own) {
      own.hits += 1;
      own.damage += damage;
      if (crit) own.crits += 1;
    }
  };

  for (const slot of schedule) {
    const meta = fighterMeta[slot.fighter];
    const tIdx = meta ? tierIndex(meta.tier) : 0;
    const hitNum = (hitCounts[slot.fighter] ?? 0) + 1;
    hitCounts[slot.fighter] = hitNum;

    let critChance = effects.critChance;
    let attackMult = 1;
    let proc: PassiveProcKind | undefined;

    if (meta?.role === 'assassin') {
      critChance = Math.min(1, critChance + PASSIVE_COMBAT_RAID.assassin.critChanceBonus[tIdx]);
    } else if (meta?.role === 'fighter') {
      const phase = raidBossPhase(hp, maxHp);
      if (phase === 1) {
        attackMult = 1 + PASSIVE_COMBAT_RAID.fighter.phase1Bonus[tIdx];
        proc = 'fury';
      } else if (phase === 2) {
        attackMult = 1 + PASSIVE_COMBAT_RAID.fighter.phase2Bonus[tIdx];
        proc = 'fury';
      }
    } else if (meta?.role === 'mage') {
      const every = PASSIVE_COMBAT_RAID.mage.everyNthHit[tIdx];
      if (hitNum % every === 0) {
        attackMult = PASSIVE_COMBAT_RAID.mage.multiplier[tIdx];
        proc = 'flash';
      }
    }

    const crit = rng() < critChance;
    const spread = 1 - DAMAGE_SPREAD + rng() * 2 * DAMAGE_SPREAD;
    const damage = Math.max(1, Math.round(slot.attack * attackMult * spread * (crit ? effects.critMultiplier : 1)));
    recordHit(slot.t, slot.fighter, damage, crit, proc);
    if (hp <= 0) break;

    if (meta?.role === 'ranger') {
      const doubleChance = PASSIVE_COMBAT_RAID.ranger.doubleChance[tIdx];
      if (rng() < doubleChance) {
        const extraCrit = rng() < critChance;
        const extraSpread = 1 - DAMAGE_SPREAD + rng() * 2 * DAMAGE_SPREAD;
        const extraDamage = Math.max(
          1,
          Math.round(
            slot.attack *
              PASSIVE_COMBAT_RAID.ranger.doubleMultiplier *
              extraSpread *
              (extraCrit ? effects.critMultiplier : 1),
          ),
        );
        recordHit(Math.min(FIGHT_MS, slot.t + 120), slot.fighter, extraDamage, extraCrit, 'double');
        if (hp <= 0) break;
      }
    }
  }

  const won = hp <= 0;
  const last = hits[hits.length - 1];
  let mvp: number | null = null;
  stats.forEach((own, index) => {
    if (own.hits > 0 && (mvp === null || own.damage > (stats[mvp]?.damage ?? 0))) mvp = index;
  });
  return {
    won,
    maxHp,
    durationMs: won && last ? last.t : FIGHT_MS,
    hits,
    stats,
    tankAura,
    firstHit: hits[0]?.fighter ?? null,
    lastHit: won && last ? last.fighter : null,
    mvp,
  };
};

// Банк монет боя: растёт с числом участников и упирается в потолок; модификатор может его увеличить
export const raidBossPot = (count: number, modifierId: RaidBossModifierId = 'none'): number => {
  const base = Math.min(
    RAID_BOSS_CONFIG.POT_CAP,
    RAID_BOSS_CONFIG.POT_BASE + RAID_BOSS_CONFIG.POT_PER_PLAYER * Math.max(0, count),
  );
  const potMult = getRaidBossModifier(modifierId).effects.pot ?? 1;
  return Math.round(base * potMult);
};

export type RaidBossReward = {
  coins: number;
  // Опыт аккаунта и опыт героя, которым бил зритель
  viewerXp: number;
  heroXp: number;
};

// Выплата каждому участнику (в порядке `stats`). Победа: 70% банка поровну и 30% по доле урона,
// последний удар даёт опыт сверху. Поражение: четверть банка поровну и мало опыта.
// Дробные монеты отбрасываются, так что сумма никогда не больше банка
export const raidBossRewards = (
  stats: readonly RaidBossFighterStats[],
  won: boolean,
  lastHit: number | null,
  modifierId: RaidBossModifierId = 'none',
): RaidBossReward[] => {
  const count = stats.length;
  if (count === 0) return [];
  const pot = raidBossPot(count, modifierId);
  const totalDamage = stats.reduce((sum, own) => sum + own.damage, 0);
  const { EQUAL_SHARE, DEFEAT_SHARE } = RAID_BOSS_CONFIG;

  return stats.map((own, index) => {
    if (!won) {
      return {
        coins: Math.floor((pot * DEFEAT_SHARE) / count),
        viewerXp: RAID_BOSS_CONFIG.VIEWER_XP_LOSS,
        heroXp: RAID_BOSS_CONFIG.HERO_XP_LOSS,
      };
    }
    const equal = Math.floor((pot * EQUAL_SHARE) / count);
    const byDamage = totalDamage > 0 ? Math.floor((pot * (1 - EQUAL_SHARE) * own.damage) / totalDamage) : 0;
    return {
      coins: equal + byDamage,
      viewerXp: RAID_BOSS_CONFIG.VIEWER_XP_WIN + (index === lastHit ? RAID_BOSS_CONFIG.LAST_HIT_XP : 0),
      heroXp: RAID_BOSS_CONFIG.HERO_XP_WIN,
    };
  });
};

// Что боя прибавляет к счётчикам ачивок зрителя (Viewer.boss*); в порядке `stats`. Первым в бою считается
// вступивший первым, а не ударивший первым: `stats` идут в порядке вступления
export type RaidBossGain = {
  fights: number;
  wins: number;
  firstBloods: number;
  lastHits: number;
  mvps: number;
  crits: number;
  smallWins: number;
};

export const raidBossGains = (fight: Pick<RaidBossFight, 'won' | 'stats' | 'lastHit' | 'mvp'>): RaidBossGain[] => {
  const small = fight.won && fight.stats.length <= RAID_BOSS_CONFIG.SMALL_SQUAD;
  return fight.stats.map((own, index) => ({
    fights: 1,
    wins: fight.won ? 1 : 0,
    firstBloods: index === 0 ? 1 : 0,
    lastHits: fight.won && fight.lastHit === index ? 1 : 0,
    mvps: fight.won && fight.mvp === index ? 1 : 0,
    crits: own.crits,
    smallWins: small ? 1 : 0,
  }));
};

export type RaidBossBatchHit = RaidBossHit & {
  // Мс от начала отрезка (0..BATCH_MS): оверлей ставит удар в нужный момент секунды
  at: number;
};

export type RaidBossBatch = {
  // Начало отрезка, мс от начала боя: пачку надо отправить в этот момент
  atMs: number;
  hits: RaidBossBatchHit[];
  bossHp: number;
};

// Режем удары на пачки по BATCH_MS: оверлей получает по одному событию в секунду, а не по тысяче
export const batchRaidBossHits = (fight: RaidBossFight): RaidBossBatch[] => {
  const { BATCH_MS } = RAID_BOSS_CONFIG;
  const buckets = new Map<number, RaidBossBatchHit[]>();
  for (const hit of fight.hits) {
    const index = Math.floor(hit.t / BATCH_MS);
    const entry = { ...hit, at: hit.t - index * BATCH_MS };
    const bucket = buckets.get(index);
    if (bucket) bucket.push(entry);
    else buckets.set(index, [entry]);
  }
  return [...buckets.keys()]
    .sort((a, b) => a - b)
    .map((index) => {
      const hits = buckets.get(index) ?? [];
      return { atMs: index * BATCH_MS, hits, bossHp: hits[hits.length - 1]?.bossHp ?? fight.maxHp };
    });
};

// Фаза босса по оставшемуся HP: 0 - обычный, 1 - злится (меньше двух третей), 2 - последний рывок (меньше трети)
export const RAID_BOSS_PHASE_AT = [2 / 3, 1 / 3] as const;
export const raidBossPhase = (hp: number, maxHp: number): 0 | 1 | 2 => {
  if (maxHp <= 0) return 0;
  const ratio = hp / maxHp;
  if (ratio > RAID_BOSS_PHASE_AT[0]) return 0;
  return ratio > RAID_BOSS_PHASE_AT[1] ? 1 : 2;
};

// Состояние таймера «раз за стрим»: что показать в пульте и на оверлее
export type RaidBossTimerStatus =
  // Тумблер выключен
  | { state: 'off' }
  // Тумблер включён, но таймер в этом процессе не работает (dev без RAID_BOSS_TIMER_TEST_MINUTES)
  | { state: 'unavailable' }
  // Тумблер включён, эфира нет: отсчёт начнётся со стартом стрима
  | { state: 'offline' }
  // Отсчёт идёт: босс выйдет в fireAt (мс). Если время прошло, ждём свободную арену или очередную проверку
  | { state: 'waiting'; fireAt: number }
  // За этот стрим босс уже вызван
  | { state: 'fired' };

export const raidBossTimerStatus = (input: {
  enabled: boolean;
  available: boolean;
  // Начало идущего стрима (ISO); null - эфира нет или он ещё не известен
  streamStartedAt: string | null;
  // Начало стрима, для которого босс уже вызван
  timerFor: string | null;
  afterMs: number;
}): RaidBossTimerStatus => {
  if (!input.enabled) return { state: 'off' };
  if (!input.available) return { state: 'unavailable' };
  if (!input.streamStartedAt) return { state: 'offline' };
  if (input.timerFor === input.streamStartedAt) return { state: 'fired' };
  const startMs = Date.parse(input.streamStartedAt);
  if (Number.isNaN(startMs)) return { state: 'offline' };
  return { state: 'waiting', fireAt: startMs + input.afterMs };
};

// Отбирает не больше `limit` повышений после боя: MVP идёт первым, дальше — самый высокий новый уровень
export const pickRaidBossLevelUps = <T extends { userId: string; to: number }>(
  entries: readonly T[],
  limit: number = RAID_BOSS_CONFIG.LEVEL_UP_ALERTS,
  mvpUserId: string | null = null,
): T[] =>
  [...entries]
    .sort((a, b) => {
      const aMvp = mvpUserId !== null && a.userId === mvpUserId ? 1 : 0;
      const bMvp = mvpUserId !== null && b.userId === mvpUserId ? 1 : 0;
      return bMvp - aMvp || b.to - a.to;
    })
    .slice(0, Math.max(0, limit));
