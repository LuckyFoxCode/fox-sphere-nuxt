// Кооп-пати на боссов Башни (2v1): правила, разбор команды, анти-абуз и симуляция боя.
// Чистые функции без базы и сети: используются ботом, оверлеем и тестами.
import { getHeroById, getHeroStats, HEROES, type HeroDefinition, type HeroStats } from './heroes';
import { getPassiveTier, PASSIVE_COMBAT_1V1, tierIndex } from './passives';
import {
  dayKey,
  getEnemy,
  resolveStrike,
  type BattleSide,
  type TowerTurn,
} from './tower';
import { currentBonus, type TowerBonus } from './towerBonus';

export const TOWER_PARTY_CONFIG = {
  PARTY_FIGHTS_PER_DAY: 2,
  INVITE_TTL_MS: 60_000,
  HELPER_STAT_SHARE: 0.5,
  BOT_MERCENARY_COST: 150,
  HELPER_REWARD_COINS: 40,
  MAX_HELPS_PER_HOST_PER_DAY: 1,
  MAX_HELPS_PER_DAY: 3,
  // Каждый N-й ход босса (когда оба героя живы) — AOE-размах по обоим героям
  BOSS_AOE_EVERY: 3,
  BOSS_AOE_SHARE: 0.6,
} as const;

const PARTY_KEYWORDS = new Set(['party', 'пати', 'паті', 'coop', 'кооп']);
const BOT_KEYWORDS = new Set(['bot', 'бот', 'merc', 'наёмник', 'наемник', 'найманець']);
const LOGIN_RE = /^[a-z0-9_]{2,25}$/;

export type TowerCommandTarget =
  | { kind: 'solo' }
  | { kind: 'party-bot' }
  | { kind: 'party-viewer'; login: string }
  | { kind: 'invalid' };

export const parseTowerArgs = (args: readonly string[]): TowerCommandTarget => {
  const first = args[0]?.trim().toLowerCase();
  if (!first) return { kind: 'solo' };
  if (!PARTY_KEYWORDS.has(first)) return { kind: 'invalid' };

  const rawTarget = args[1]?.trim().toLowerCase();
  if (!rawTarget) return { kind: 'invalid' };
  if (BOT_KEYWORDS.has(rawTarget)) return { kind: 'party-bot' };

  const login = rawTarget.replace(/^@+/, '');
  if (!LOGIN_RE.test(login)) return { kind: 'invalid' };
  return { kind: 'party-viewer', login };
};

export const partyFightsLeft = (used: number, usedDay: string, today: string = dayKey()): number =>
  Math.max(0, TOWER_PARTY_CONFIG.PARTY_FIGHTS_PER_DAY - (usedDay === today ? used : 0));

export const countsForHelperStats = (helpsForHostToday: number, helpsTotalToday: number): boolean =>
  helpsForHostToday < TOWER_PARTY_CONFIG.MAX_HELPS_PER_HOST_PER_DAY &&
  helpsTotalToday < TOWER_PARTY_CONFIG.MAX_HELPS_PER_DAY;

// Выбор героя-наёмника для `!tower party bot`: случайный открытый герой (кроме героя хоста, если есть выбор)
export const pickMercenaryHero = (hostHeroId: string, rng: () => number = Math.random): HeroDefinition => {
  const pool = HEROES.filter((hero) => hero.access === 'all' && hero.id !== hostHeroId);
  const list = pool.length > 0 ? pool : HEROES;
  const index = Math.min(list.length - 1, Math.floor(rng() * list.length));
  return list[index]!;
};

const round2 = (value: number): number => Math.round(value * 100) / 100;
const MAX_TURNS = 240;

export type PartyBattle = {
  won: boolean;
  timedOut: boolean;
  heroMaxHp: number;
  helperMaxHp: number;
  enemyMaxHp: number;
  turns: TowerTurn[];
};

export type TowerPartyFight = {
  won: boolean;
  heroMaxHp: number;
  helperMaxHp: number;
  enemyMaxHp: number;
  helperEffectiveLevel: number;
  turns: TowerTurn[];
  bonus: string;
};

// Бой 2v1: хост + помощник против босса.
// - Если в пати ровно один танк и он жив, обычные удары босса идут в него; иначе строго по очереди хост ↔ помощник.
// - При падении одного из героев оставшийся бьётся до конца.
// - Каждый BOSS_AOE_EVERY ход босса (пока оба живы) — AOE-размах по обоим героям на BOSS_AOE_SHARE урона.
export const runPartyBattle = (
  host: BattleSide,
  helper: BattleSide,
  enemy: BattleSide,
  rng: () => number = Math.random,
): PartyBattle => {
  let heroHp = host.health;
  let helperHp = helper.health;
  let enemyHp = enemy.health;
  let heroCharge = 0;
  let helperCharge = 0;
  let enemyCharge = 0;
  let bossAttacks = 0;
  let alternateTarget: 'hero' | 'helper' = 'hero';

  const hostIsTank = host.passive?.role === 'tank';
  const helperIsTank = helper.passive?.role === 'tank';
  const turns: TowerTurn[] = [];

  const result = (won: boolean, timedOut: boolean): PartyBattle => ({
    won,
    timedOut,
    heroMaxHp: host.health,
    helperMaxHp: helper.health,
    enemyMaxHp: enemy.health,
    turns,
  });

  const applyHeroThorns = (who: 'hero' | 'helper', side: BattleSide, incomingDamage: number): boolean => {
    if (side.passive?.role !== 'tank') return false;
    const reflect = PASSIVE_COMBAT_1V1.tank.thornsReflect[tierIndex(side.passive.tier)];
    const thornsDamage = Math.max(1, round2(incomingDamage * reflect));
    enemyHp = Math.max(0, round2(enemyHp - thornsDamage));
    turns.push({ by: who, damage: thornsDamage, heroHp, helperHp, enemyHp, proc: 'thorns' });
    return enemyHp <= 0;
  };

  const pickBossTarget = (): 'hero' | 'helper' => {
    if (heroHp > 0 && helperHp > 0) {
      if (hostIsTank && !helperIsTank) return 'hero';
      if (helperIsTank && !hostIsTank) return 'helper';
      const chosen = alternateTarget;
      alternateTarget = alternateTarget === 'hero' ? 'helper' : 'hero';
      return chosen;
    }
    return heroHp > 0 ? 'hero' : 'helper';
  };

  const allyAct = (who: 'hero' | 'helper', side: BattleSide): boolean => {
    const attackerHp = who === 'hero' ? heroHp : helperHp;
    const strike = resolveStrike(side, enemy, attackerHp, rng);
    enemyHp = Math.max(0, round2(enemyHp - strike.damage));
    turns.push({
      by: who,
      damage: strike.damage,
      heroHp,
      helperHp,
      enemyHp,
      ...(strike.proc ? { proc: strike.proc } : {}),
    });
    if (enemyHp <= 0) return true;
    if (strike.doubleDamage !== undefined && turns.length < MAX_TURNS) {
      enemyHp = Math.max(0, round2(enemyHp - strike.doubleDamage));
      turns.push({ by: who, damage: strike.doubleDamage, heroHp, helperHp, enemyHp, proc: 'double' });
      if (enemyHp <= 0) return true;
    }
    return false;
  };

  while (turns.length < MAX_TURNS) {
    if (heroHp > 0) heroCharge += host.speed;
    if (helperHp > 0) helperCharge += helper.speed;
    enemyCharge += enemy.speed;

    while ((heroHp > 0 && heroCharge >= 1) || (helperHp > 0 && helperCharge >= 1) || enemyCharge >= 1) {
      if (turns.length >= MAX_TURNS) return result(false, true);

      // Порядок при равенстве заряда: хост -> помощник -> босс
      const hCharge = heroHp > 0 ? heroCharge : -1;
      const pCharge = helperHp > 0 ? helperCharge : -1;

      if (hCharge >= 1 && hCharge >= pCharge && hCharge >= enemyCharge) {
        heroCharge -= 1;
        if (allyAct('hero', host)) return result(true, false);
      } else if (pCharge >= 1 && pCharge >= enemyCharge) {
        helperCharge -= 1;
        if (allyAct('helper', helper)) return result(true, false);
      } else {
        enemyCharge -= 1;
        bossAttacks += 1;
        const isAoe = heroHp > 0 && helperHp > 0 && bossAttacks % TOWER_PARTY_CONFIG.BOSS_AOE_EVERY === 0;

        if (isAoe) {
          const hitHost = resolveStrike(enemy, host, enemyHp, rng);
          const hitHelper = resolveStrike(enemy, helper, enemyHp, rng);
          const hostDmg = Math.max(1, round2(hitHost.damage * TOWER_PARTY_CONFIG.BOSS_AOE_SHARE));
          const helperDmg = Math.max(1, round2(hitHelper.damage * TOWER_PARTY_CONFIG.BOSS_AOE_SHARE));
          heroHp = Math.max(0, round2(heroHp - hostDmg));
          helperHp = Math.max(0, round2(helperHp - helperDmg));
          turns.push({
            by: 'enemy',
            target: 'both',
            aoe: true,
            damage: hostDmg,
            helperDamage: helperDmg,
            heroHp,
            helperHp,
            enemyHp,
          });
          if (heroHp <= 0 && helperHp <= 0) return result(false, false);
          if (applyHeroThorns('hero', host, hostDmg)) return result(true, false);
          if (turns.length < MAX_TURNS && applyHeroThorns('helper', helper, helperDmg)) return result(true, false);
        } else {
          const target = pickBossTarget();
          const defender = target === 'hero' ? host : helper;
          const strike = resolveStrike(enemy, defender, enemyHp, rng);
          if (target === 'hero') {
            heroHp = Math.max(0, round2(heroHp - strike.damage));
          } else {
            helperHp = Math.max(0, round2(helperHp - strike.damage));
          }
          turns.push({
            by: 'enemy',
            target,
            damage: strike.damage,
            heroHp,
            helperHp,
            enemyHp,
            ...(strike.proc ? { proc: strike.proc } : {}),
          });
          if (heroHp <= 0 && helperHp <= 0) return result(false, false);
          if (applyHeroThorns(target, defender, strike.damage)) return result(true, false);
        }
      }
    }
  }
  return result(false, true);
};

export const simulatePartyFight = (
  hostInfo: { heroId: string; level: number; ascension?: number },
  helperInfo: { heroId: string; level: number; ascension?: number },
  floor: number,
  bonus: TowerBonus = currentBonus(),
  rng: () => number = Math.random,
): TowerPartyFight => {
  const hostDef = getHeroById(hostInfo.heroId);
  const hostAsc = hostInfo.ascension ?? 0;
  const hostBase: HeroStats = getHeroStats(hostInfo.heroId, hostInfo.level, hostAsc);
  const host: BattleSide = {
    health: Math.round(hostBase.health * (bonus.hero.health ?? 1)),
    attack: hostBase.attack * (bonus.hero.attack ?? 1),
    defense: hostBase.defense * (bonus.hero.defense ?? 1),
    speed: hostBase.speed * (bonus.hero.speed ?? 1),
    passive: { role: hostDef.role, tier: getPassiveTier(hostDef, hostInfo.level, hostAsc) },
  };

  const helperDef = getHeroById(helperInfo.heroId);
  const helperAsc = helperInfo.ascension ?? 0;
  const helperEffectiveLevel = Math.min(helperInfo.level, hostInfo.level);
  const helperBase: HeroStats = getHeroStats(helperInfo.heroId, helperEffectiveLevel, helperAsc);
  const helper: BattleSide = {
    health: Math.max(1, Math.round(helperBase.health * TOWER_PARTY_CONFIG.HELPER_STAT_SHARE * (bonus.hero.health ?? 1))),
    attack: Math.max(1, round2(helperBase.attack * TOWER_PARTY_CONFIG.HELPER_STAT_SHARE * (bonus.hero.attack ?? 1))),
    defense: Math.max(0, round2(helperBase.defense * TOWER_PARTY_CONFIG.HELPER_STAT_SHARE * (bonus.hero.defense ?? 1))),
    speed: helperBase.speed * (bonus.hero.speed ?? 1),
    passive: { role: helperDef.role, tier: getPassiveTier(helperDef, helperEffectiveLevel, helperAsc) },
  };

  const enemyDef = getEnemy(floor);
  const raw = enemyDef.stats;
  const enemy: BattleSide = {
    ...raw,
    health: Math.round(raw.health * (bonus.enemy.health ?? 1)),
    defense: raw.defense * (bonus.enemy.defense ?? 1),
    ...(enemyDef.passive ? { passive: enemyDef.passive } : {}),
  };

  const battle = runPartyBattle(host, helper, enemy, rng);
  return {
    won: battle.won,
    heroMaxHp: battle.heroMaxHp,
    helperMaxHp: battle.helperMaxHp,
    enemyMaxHp: battle.enemyMaxHp,
    helperEffectiveLevel,
    turns: battle.turns,
    bonus: bonus.id,
  };
};
