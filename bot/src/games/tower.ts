// Башня героев: бой (1v1 и кооп-пати 2v1 на боссах), награды и прогресс в базе, плюс очередь на оверлее.
// Правила и числа живут в shared/tower.ts и shared/towerParty.ts; здесь только запись результата, приглашения и показ.
import { getHeroById, resolveHeroSkinKey } from '../../../shared/heroes';
import { isDuelableLogin } from '../../../shared/duel';
import { applyBattleCoinsBonus, applyHeroXpBonus } from '../../../shared/passives';
import type { TowerFightPayload } from '../../../shared/events';
import {
  applyHeroXp,
  attemptsLeft,
  dayKey,
  fightDurationMs,
  floorCoins,
  floorXp,
  getEnemy,
  isBossFloor,
  lossXp,
  overflowAccountXp,
  simulateFight,
  TOWER_CONFIG,
  TOWER_FLOORS,
  type TowerFight,
} from '../../../shared/tower';
import {
  countsForHelperStats,
  partyFightsLeft,
  pickMercenaryHero,
  simulatePartyFight,
  TOWER_PARTY_CONFIG,
  type TowerPartyFight,
} from '../../../shared/towerParty';
import { watchAchievements } from '../economy/achievements';
import { prisma } from '../core/db';
import { getActiveHero, invalidateActiveHeroCache } from '../economy/heroes';
import { nextFightId } from '../core/fightId';
import { clearPendingInvite, isViewerInPendingInvite, registerPendingInvite } from '../core/pendingInvite';
import { emitEvent } from '../core/socket';

export type TowerOutcome =
  | { status: 'no-attempts' }
  | { status: 'complete' }
  | {
      status: 'fought';
      heroId: string;
      heroSkin: string;
      level: number;
      ascension: number;
      floor: number;
      fight: TowerFight;
      coins: number;
      xp: number;
      // XP аккаунта: конвертация «сгоревшего» опыта на Lv 50 + бонус за первое покорение 100-го этажа
      accountXp: number;
      firstConquer: boolean;
      // Новый уровень героя, если он вырос
      levelUp: number | null;
      left: number;
    };

export type TowerPartyHelperInfo = {
  isBot: boolean;
  viewerId: number | null;
  twitchId: string | null;
  name: string;
  heroId: string;
  spriteId: string;
  level: number;
  ascension: number;
  tint: number | null;
};

export type TowerPartyOutcome =
  | { status: 'no-attempts' }
  | { status: 'complete' }
  | { status: 'not-boss'; floor: number }
  | { status: 'need-solo-fail'; floor: number }
  | { status: 'no-party-limit' }
  | { status: 'bot-broke'; have: number }
  | {
      status: 'fought';
      heroId: string;
      heroSkin: string;
      level: number;
      ascension: number;
      floor: number;
      fight: TowerPartyFight;
      helper: TowerPartyHelperInfo;
      helperCoins: number;
      helperCounted: boolean;
      coins: number;
      xp: number;
      accountXp: number;
      firstConquer: boolean;
      levelUp: number | null;
      left: number;
    };

// Одной транзакцией: попытка тратится, при победе героя двигаем этаж, опыт и (раз на зрителя) монеты.
// При поражении на босс-этаже фиксируем towerFailedFloor, чтобы открыть !tower party.
export const runTowerFight = async (viewerId: number): Promise<TowerOutcome> => {
  const activeHero = await getActiveHero(viewerId);
  const heroId = activeHero.heroId;
  const today = dayKey();

  return prisma.$transaction(async (tx): Promise<TowerOutcome> => {
    const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
    if (attemptsLeft(viewer.towerAttemptsUsed, viewer.towerAttemptsDay, today) <= 0) return { status: 'no-attempts' };

    const row = await tx.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId, heroId } } });
    const floor = row.towerFloor + 1;
    if (floor > TOWER_FLOORS) return { status: 'complete' };

    const fight = simulateFight(heroId, row.level, floor, undefined, undefined, row.ascension);
    const usedToday = (viewer.towerAttemptsDay === today ? viewer.towerAttemptsUsed : 0) + 1;
    const heroDef = getHeroById(heroId);
    const wasMaxLevel = row.level >= heroDef.maxLevel;
    const firstConquer = fight.won && floor === TOWER_FLOORS && floor > viewer.towerBest;
    const failedBossUpdate = !fight.won && isBossFloor(floor) ? { towerFailedFloor: floor } : {};

    let coins = 0;
    let xp = 0;
    let accountXp = 0;
    let levelUp: number | null = null;

    // Опыт героя идёт и за поражение (меньше): иначе упёршийся в босса герой никогда не вырастет.
    // На максимальном уровне (Lv 50) часть опыта конвертируется в XP аккаунта зрителя.
    const rawHeroXp = applyHeroXpBonus(heroId, fight.won ? floorXp(floor) : lossXp(floor));
    if (wasMaxLevel) {
      accountXp += overflowAccountXp(rawHeroXp, true);
      if (fight.won || !fight.won && isBossFloor(floor)) {
        await tx.viewerHero.update({
          where: { id: row.id },
          data: { ...(fight.won ? { towerFloor: floor } : {}), ...failedBossUpdate },
        });
      }
    } else {
      xp = rawHeroXp;
      const grown = applyHeroXp(row.level, row.xp, xp, heroDef.maxLevel);
      await tx.viewerHero.update({
        where: { id: row.id },
        data: {
          ...(fight.won ? { towerFloor: floor } : {}),
          ...failedBossUpdate,
          level: grown.level,
          xp: grown.xp,
        },
      });
      if (grown.levelsGained > 0) {
        levelUp = grown.level;
        invalidateActiveHeroCache(viewerId);
      }
    }

    if (firstConquer) {
      accountXp += TOWER_CONFIG.FINAL_FLOOR_ACCOUNT_XP;
    }

    if (fight.won) {
      // Монеты платятся за этаж один раз на зрителя: второй герой на уже оплаченном этаже получает только опыт
      if (floor > viewer.towerBest) {
        coins = applyBattleCoinsBonus(heroId, floorCoins(floor));
        await tx.coinHistory.create({
          data: { viewerId, amount: coins, reason: 'TOWER_REWARD', details: `Floor ${floor}: ${heroId}` },
        });
      }
    }

    await tx.viewer.update({
      where: { id: viewerId },
      data: {
        towerAttemptsUsed: usedToday,
        towerAttemptsDay: today,
        ...(coins > 0 ? { coins: { increment: coins }, towerBest: floor } : {}),
      },
    });

    return {
      status: 'fought',
      heroId,
      heroSkin: activeHero.skin,
      level: row.level,
      ascension: row.ascension,
      floor,
      fight,
      coins,
      xp,
      accountXp,
      firstConquer,
      levelUp,
      left: attemptsLeft(usedToday, today, today),
    };
  });
};

const MERCENARY_TINT = 0x9ad0ff;

export type PartyHelperSource =
  | { kind: 'bot' }
  | { kind: 'viewer'; viewerId: number; twitchId: string; displayName: string };

// Пати-бой 2v1 на босс-этаже: попытка и дневной лимит пати списываются в одной транзакции.
export const runTowerPartyFight = async (
  hostViewerId: number,
  helperSource: PartyHelperSource,
): Promise<TowerPartyOutcome> => {
  const hostHero = await getActiveHero(hostViewerId);
  const helperActive = helperSource.kind === 'viewer' ? await getActiveHero(helperSource.viewerId) : null;
  const today = dayKey();

  return prisma.$transaction(async (tx): Promise<TowerPartyOutcome> => {
    const host = await tx.viewer.findUniqueOrThrow({ where: { id: hostViewerId } });
    if (attemptsLeft(host.towerAttemptsUsed, host.towerAttemptsDay, today) <= 0) return { status: 'no-attempts' };
    if (partyFightsLeft(host.towerPartyUsed, host.towerPartyDay, today) <= 0) return { status: 'no-party-limit' };

    const row = await tx.viewerHero.findUniqueOrThrow({
      where: { viewerId_heroId: { viewerId: hostViewerId, heroId: hostHero.heroId } },
    });
    const floor = row.towerFloor + 1;
    if (floor > TOWER_FLOORS) return { status: 'complete' };
    if (!isBossFloor(floor)) return { status: 'not-boss', floor };
    if (row.towerFailedFloor !== floor) return { status: 'need-solo-fail', floor };

    if (helperSource.kind === 'bot') {
      const cost = TOWER_PARTY_CONFIG.BOT_MERCENARY_COST;
      const debited = await tx.viewer.updateMany({
        where: { id: hostViewerId, coins: { gte: cost } },
        data: { coins: { decrement: cost } },
      });
      if (debited.count === 0) return { status: 'bot-broke', have: host.coins };
      await tx.coinHistory.create({
        data: { viewerId: hostViewerId, amount: -cost, reason: 'TOWER_PARTY_BOT', details: `Floor ${floor}` },
      });
    }

    const mercDef = helperSource.kind === 'bot' ? pickMercenaryHero(hostHero.heroId) : null;
    const helperHeroId = helperActive ? helperActive.heroId : mercDef!.id;
    const helperRawLevel = helperActive ? helperActive.level : row.level;
    const helperAsc = helperActive ? helperActive.ascension : 0;

    const fight = simulatePartyFight(
      { heroId: hostHero.heroId, level: row.level, ascension: row.ascension },
      { heroId: helperHeroId, level: helperRawLevel, ascension: helperAsc },
      floor,
    );

    const helperSpriteId = helperActive
      ? helperActive.skin
      : resolveHeroSkinKey(helperHeroId, fight.helperEffectiveLevel);
    const helperInfo: TowerPartyHelperInfo = {
      isBot: helperSource.kind === 'bot',
      viewerId: helperSource.kind === 'viewer' ? helperSource.viewerId : null,
      twitchId: helperSource.kind === 'viewer' ? helperSource.twitchId : null,
      name: helperSource.kind === 'viewer' ? helperSource.displayName : 'Mercenary',
      heroId: helperHeroId,
      spriteId: helperSpriteId,
      level: fight.helperEffectiveLevel,
      ascension: helperAsc,
      tint: helperSource.kind === 'bot' ? MERCENARY_TINT : null,
    };

    const usedToday = (host.towerAttemptsDay === today ? host.towerAttemptsUsed : 0) + 1;
    const partyUsedToday = (host.towerPartyDay === today ? host.towerPartyUsed : 0) + 1;
    const heroDef = getHeroById(hostHero.heroId);
    const wasMaxLevel = row.level >= heroDef.maxLevel;
    const firstConquer = fight.won && floor === TOWER_FLOORS && floor > host.towerBest;

    let coins = 0;
    let xp = 0;
    let accountXp = 0;
    let levelUp: number | null = null;

    const rawHeroXp = applyHeroXpBonus(hostHero.heroId, fight.won ? floorXp(floor) : lossXp(floor));
    if (wasMaxLevel) {
      accountXp += overflowAccountXp(rawHeroXp, true);
      if (fight.won) {
        await tx.viewerHero.update({ where: { id: row.id }, data: { towerFloor: floor } });
      }
    } else {
      xp = rawHeroXp;
      const grown = applyHeroXp(row.level, row.xp, xp, heroDef.maxLevel);
      await tx.viewerHero.update({
        where: { id: row.id },
        data: { ...(fight.won ? { towerFloor: floor } : {}), level: grown.level, xp: grown.xp },
      });
      if (grown.levelsGained > 0) {
        levelUp = grown.level;
        invalidateActiveHeroCache(hostViewerId);
      }
    }

    if (firstConquer) accountXp += TOWER_CONFIG.FINAL_FLOOR_ACCOUNT_XP;

    if (fight.won && floor > host.towerBest) {
      coins = applyBattleCoinsBonus(hostHero.heroId, floorCoins(floor));
      await tx.coinHistory.create({
        data: { viewerId: hostViewerId, amount: coins, reason: 'TOWER_REWARD', details: `Floor ${floor} (party): ${hostHero.heroId}` },
      });
    }

    await tx.viewer.update({
      where: { id: hostViewerId },
      data: {
        towerAttemptsUsed: usedToday,
        towerAttemptsDay: today,
        towerPartyUsed: partyUsedToday,
        towerPartyDay: today,
        ...(coins > 0 ? { coins: { increment: coins }, towerBest: floor } : {}),
      },
    });

    // Награда и зачёт в «Хелпер» живому помощнику при победе (с анти-абузом)
    let helperCoins = 0;
    let helperCounted = false;
    if (fight.won && helperSource.kind === 'viewer') {
      const [helpsForHost, helpsTotal] = await Promise.all([
        tx.towerHelpLog.count({
          where: { helperId: helperSource.viewerId, hostId: hostViewerId, day: today, counted: true },
        }),
        tx.towerHelpLog.count({
          where: { helperId: helperSource.viewerId, day: today, counted: true },
        }),
      ]);
      helperCounted = countsForHelperStats(helpsForHost, helpsTotal);
      await tx.towerHelpLog.create({
        data: { helperId: helperSource.viewerId, hostId: hostViewerId, day: today, counted: helperCounted },
      });
      if (helperCounted) {
        helperCoins = TOWER_PARTY_CONFIG.HELPER_REWARD_COINS;
        await tx.viewer.update({
          where: { id: helperSource.viewerId },
          data: { coins: { increment: helperCoins }, towerHelps: { increment: 1 } },
        });
        await tx.coinHistory.create({
          data: {
            viewerId: helperSource.viewerId,
            amount: helperCoins,
            reason: 'TOWER_HELPER_REWARD',
            details: `Floor ${floor} with ${host.username}`,
          },
        });
      }
    }

    return {
      status: 'fought',
      heroId: hostHero.heroId,
      heroSkin: hostHero.skin,
      level: row.level,
      ascension: row.ascension,
      floor,
      fight,
      helper: helperInfo,
      helperCoins,
      helperCounted,
      coins,
      xp,
      accountXp,
      firstConquer,
      levelUp,
      left: attemptsLeft(usedToday, today, today),
    };
  });
};

// Быстрая проверка перед постановкой в очередь, чтобы не занимать место тому, у кого нет попыток
export const hasTowerAttempts = async (viewerId: number): Promise<boolean> => {
  const viewer = await prisma.viewer.findUniqueOrThrow({
    where: { id: viewerId },
    select: { towerAttemptsUsed: true, towerAttemptsDay: true },
  });
  return attemptsLeft(viewer.towerAttemptsUsed, viewer.towerAttemptsDay) > 0;
};

export type PartyPreflight =
  | { ok: true; floor: number; heroId: string; level: number; ascension: number; coins: number }
  | { ok: false; reason: 'no-attempts' | 'complete' | 'no-party-limit' }
  | { ok: false; reason: 'not-boss' | 'need-solo-fail'; floor: number };

// Предпроверка условий пати до отправки приглашения или найма бота
export const checkPartyEligibility = async (viewerId: number): Promise<PartyPreflight> => {
  const activeHero = await getActiveHero(viewerId);
  const today = dayKey();
  const [viewer, row] = await Promise.all([
    prisma.viewer.findUniqueOrThrow({
      where: { id: viewerId },
      select: {
        coins: true,
        towerAttemptsUsed: true,
        towerAttemptsDay: true,
        towerPartyUsed: true,
        towerPartyDay: true,
      },
    }),
    prisma.viewerHero.findUniqueOrThrow({
      where: { viewerId_heroId: { viewerId, heroId: activeHero.heroId } },
      select: { towerFloor: true, towerFailedFloor: true, level: true, ascension: true },
    }),
  ]);
  if (attemptsLeft(viewer.towerAttemptsUsed, viewer.towerAttemptsDay, today) <= 0) {
    return { ok: false, reason: 'no-attempts' };
  }
  if (partyFightsLeft(viewer.towerPartyUsed, viewer.towerPartyDay, today) <= 0) {
    return { ok: false, reason: 'no-party-limit' };
  }
  const floor = row.towerFloor + 1;
  if (floor > TOWER_FLOORS) return { ok: false, reason: 'complete' };
  if (!isBossFloor(floor)) return { ok: false, reason: 'not-boss', floor };
  if (row.towerFailedFloor !== floor) return { ok: false, reason: 'need-solo-fail', floor };
  return {
    ok: true,
    floor,
    heroId: activeHero.heroId,
    level: row.level,
    ascension: row.ascension,
    coins: viewer.coins,
  };
};

// --- Приглашения в кооп-пати (60 с, попытка списывается только при !accept) ---

type PartySide = { viewerId: number; twitchId: string; name: string };

type PartyInvite = {
  inviteId: number;
  host: PartySide;
  helper: PartySide;
  floor: number;
  announce: (outcome: TowerPartyOutcome) => Promise<void>;
  onExpire: (helperName: string) => Promise<void>;
  timer: ReturnType<typeof setTimeout>;
};

const partyByHost = new Map<string, PartyInvite>();
const partyByHelper = new Map<string, PartyInvite>();

const isPartyBusy = (twitchId: string): boolean =>
  partyByHost.has(twitchId) || partyByHelper.has(twitchId) || isViewerInPendingInvite(twitchId);

const closePartyInvite = (invite: PartyInvite): void => {
  clearTimeout(invite.timer);
  partyByHost.delete(invite.host.twitchId);
  partyByHelper.delete(invite.helper.twitchId);
  clearPendingInvite(invite.inviteId);
};

const findViewerByLogin = async (login: string): Promise<{ id: number; twitchId: string; username: string } | null> => {
  const rows = await prisma.viewer.findMany({
    where: { username: { contains: login } },
    select: { id: true, twitchId: true, username: true },
  });
  return rows.find((row) => row.username.toLowerCase() === login) ?? null;
};

export type OpenPartyInviteResult =
  | { status: 'busy' }
  | { status: 'cannot' }
  | { status: 'not-found' }
  | { status: 'helper-busy'; helper: string }
  | { status: 'opened'; helper: string; floor: number; boss: string; hero: string; ascension: number };

export const openPartyInvite = async (
  host: { viewerId: number; twitchId: string; displayName: string },
  eligibility: Extract<PartyPreflight, { ok: true }>,
  targetLogin: string,
  prefix: string,
  callbacks: {
    announce: (outcome: TowerPartyOutcome) => Promise<void>;
    onExpire: (helperName: string) => Promise<void>;
  },
): Promise<OpenPartyInviteResult> => {
  if (isPartyBusy(host.twitchId)) return { status: 'busy' };
  if (!isDuelableLogin(targetLogin, host.displayName)) return { status: 'cannot' };
  const helper = await findViewerByLogin(targetLogin);
  if (!helper) return { status: 'not-found' };
  if (helper.id === host.viewerId) return { status: 'cannot' };
  if (isPartyBusy(helper.twitchId)) return { status: 'helper-busy', helper: helper.username };

  const inviteId = registerPendingInvite({
    kind: 'tower-party',
    fromTwitchId: host.twitchId,
    from: host.displayName,
    toTwitchId: helper.twitchId,
    to: helper.username,
    durationMs: TOWER_PARTY_CONFIG.INVITE_TTL_MS,
    command: `${prefix}accept`,
    floor: eligibility.floor,
  });

  const invite: PartyInvite = {
    inviteId,
    host: { viewerId: host.viewerId, twitchId: host.twitchId, name: host.displayName },
    helper: { viewerId: helper.id, twitchId: helper.twitchId, name: helper.username },
    floor: eligibility.floor,
    announce: callbacks.announce,
    onExpire: callbacks.onExpire,
    timer: setTimeout(() => {
      closePartyInvite(invite);
      void callbacks
        .onExpire(helper.username)
        .catch((error: unknown) => console.error('[tower-party] сообщение о таймауте не отправлено:', error));
    }, TOWER_PARTY_CONFIG.INVITE_TTL_MS),
  };

  partyByHost.set(invite.host.twitchId, invite);
  partyByHelper.set(invite.helper.twitchId, invite);

  return {
    status: 'opened',
    helper: helper.username,
    floor: eligibility.floor,
    boss: getEnemy(eligibility.floor).name,
    hero: getHeroById(eligibility.heroId).name,
    ascension: eligibility.ascension,
  };
};

export const hasPartyInviteFor = (helperTwitchId: string): boolean => partyByHelper.has(helperTwitchId);

export const declinePartyInvite = (helperTwitchId: string): { host: string; helper: string } | null => {
  const invite = partyByHelper.get(helperTwitchId);
  if (!invite) return null;
  closePartyInvite(invite);
  return { host: invite.host.name, helper: invite.helper.name };
};

export type AcceptPartyResult =
  | { status: 'none' }
  | { status: 'queued'; host: string; position: number };

export const acceptPartyInvite = (helperTwitchId: string): AcceptPartyResult => {
  const invite = partyByHelper.get(helperTwitchId);
  if (!invite) return { status: 'none' };
  closePartyInvite(invite);

  const position = enqueueTowerParty({
    hostViewerId: invite.host.viewerId,
    hostTwitchId: invite.host.twitchId,
    hostDisplayName: invite.host.name,
    helperSource: {
      kind: 'viewer',
      viewerId: invite.helper.viewerId,
      twitchId: invite.helper.twitchId,
      displayName: invite.helper.name,
    },
    announce: invite.announce,
  });
  return { status: 'queued', host: invite.host.name, position };
};

// --- Очередь боёв на арене Башни (общая для 1v1 и 2v1) ---

type SoloQueueEntry = {
  kind: 'solo';
  viewerId: number;
  twitchId: string;
  displayName: string;
  announce: (outcome: TowerOutcome) => Promise<void>;
};

type PartyQueueEntry = {
  kind: 'party';
  hostViewerId: number;
  hostTwitchId: string;
  hostDisplayName: string;
  helperSource: PartyHelperSource;
  announce: (outcome: TowerPartyOutcome) => Promise<void>;
};

type QueueEntry = SoloQueueEntry | PartyQueueEntry;

const queue: QueueEntry[] = [];
let running = false;
// Чей бой идёт сейчас: он уже вышел из очереди, но второй раз вставать ему рано
let currentTwitchId: string | null = null;

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const entryTwitchId = (entry: QueueEntry): string => (entry.kind === 'solo' ? entry.twitchId : entry.hostTwitchId);
const entryDisplayName = (entry: QueueEntry): string =>
  entry.kind === 'solo' ? entry.displayName : entry.hostDisplayName;

export const isQueued = (twitchId: string): boolean =>
  currentTwitchId === twitchId || queue.some((entry) => entryTwitchId(entry) === twitchId);

// Место в очереди, считая текущий бой (1 - следующий после идущего показа, либо сразу)
export const enqueueTower = (entry: Omit<SoloQueueEntry, 'kind'>): number => {
  queue.push({ kind: 'solo', ...entry });
  void drain();
  return queue.length + (running ? 1 : 0);
};

export const enqueueTowerParty = (entry: Omit<PartyQueueEntry, 'kind'>): number => {
  queue.push({ kind: 'party', ...entry });
  void drain();
  return queue.length + (running ? 1 : 0);
};

const toPayload = (entry: SoloQueueEntry, outcome: Extract<TowerOutcome, { status: 'fought' }>): TowerFightPayload => {
  const hero = getHeroById(outcome.heroId);
  const enemy = getEnemy(outcome.floor);
  return {
    id: nextFightId(),
    userId: entry.twitchId,
    displayName: entry.displayName,
    heroId: outcome.heroId,
    heroSkin: outcome.heroSkin,
    ...(outcome.ascension > 0 ? { heroAscension: outcome.ascension } : {}),
    level: outcome.level,
    floor: outcome.floor,
    won: outcome.fight.won,
    ...(outcome.firstConquer ? { firstConquer: true } : {}),
    hero: { name: hero.name, maxHp: outcome.fight.heroMaxHp },
    enemy: { kind: enemy.kind, spriteId: enemy.spriteId, name: enemy.name, maxHp: outcome.fight.enemyMaxHp, tint: enemy.tint },
    turns: outcome.fight.turns,
    bonus: outcome.fight.bonus,
    queued: queue.map(entryDisplayName),
  };
};

const toPartyPayload = (
  entry: PartyQueueEntry,
  outcome: Extract<TowerPartyOutcome, { status: 'fought' }>,
): TowerFightPayload => {
  const hero = getHeroById(outcome.heroId);
  const enemy = getEnemy(outcome.floor);
  return {
    id: nextFightId(),
    mode: 'party',
    userId: entry.hostTwitchId,
    displayName: `${entry.hostDisplayName} + ${outcome.helper.name}`,
    heroId: outcome.heroId,
    heroSkin: outcome.heroSkin,
    ...(outcome.ascension > 0 ? { heroAscension: outcome.ascension } : {}),
    level: outcome.level,
    floor: outcome.floor,
    won: outcome.fight.won,
    ...(outcome.firstConquer ? { firstConquer: true } : {}),
    hero: { name: hero.name, maxHp: outcome.fight.heroMaxHp },
    helper: {
      name: outcome.helper.isBot ? `${getHeroById(outcome.helper.heroId).name} (Bot)` : outcome.helper.name,
      heroId: outcome.helper.heroId,
      spriteId: outcome.helper.spriteId,
      level: outcome.helper.level,
      ...(outcome.helper.ascension > 0 ? { ascension: outcome.helper.ascension } : {}),
      maxHp: outcome.fight.helperMaxHp,
      tint: outcome.helper.tint,
      ...(outcome.helper.isBot ? { isBot: true } : {}),
    },
    enemy: { kind: enemy.kind, spriteId: enemy.spriteId, name: enemy.name, maxHp: outcome.fight.enemyMaxHp, tint: enemy.tint },
    turns: outcome.fight.turns,
    bonus: outcome.fight.bonus,
    queued: queue.map(entryDisplayName),
  };
};

const drain = async (): Promise<void> => {
  if (running) return;
  running = true;
  try {
    for (let entry = queue.shift(); entry; entry = queue.shift()) {
      currentTwitchId = entryTwitchId(entry);
      try {
        if (entry.kind === 'solo') {
          const checkAchievements = await watchAchievements({
            viewerId: entry.viewerId,
            twitchId: entry.twitchId,
            username: entry.displayName,
          });
          const outcome = await runTowerFight(entry.viewerId);
          if (outcome.status === 'fought') {
            emitEvent('tower:fight', toPayload(entry, outcome));
            console.log(
              `[tower] ${entry.displayName}: ${outcome.heroId} L${outcome.level}, этаж ${outcome.floor}, ${outcome.fight.won ? 'победа' : 'поражение'}`,
            );
            await wait(fightDurationMs(outcome.fight.turns.length, outcome.firstConquer));
            // Алерт после боя, когда арена уже ушла: повышение героя не должно лечь поверх неё
            if (outcome.levelUp) {
              emitEvent('hero:level-up', {
                userId: entry.twitchId,
                username: entry.displayName,
                heroId: outcome.heroId,
                fromLevel: outcome.level,
                newLevel: outcome.levelUp,
              });
            }
            // Этаж, босс, уровень героя, отряд: ступени башни тоже только после боя
            await checkAchievements();
          }
          await entry.announce(outcome);
        } else {
          const checkHostAch = await watchAchievements({
            viewerId: entry.hostViewerId,
            twitchId: entry.hostTwitchId,
            username: entry.hostDisplayName,
          });
          const checkHelperAch =
            entry.helperSource.kind === 'viewer'
              ? await watchAchievements({
                  viewerId: entry.helperSource.viewerId,
                  twitchId: entry.helperSource.twitchId,
                  username: entry.helperSource.displayName,
                })
              : async () => {};
          const outcome = await runTowerPartyFight(entry.hostViewerId, entry.helperSource);
          if (outcome.status === 'fought') {
            emitEvent('tower:fight', toPartyPayload(entry, outcome));
            console.log(
              `[tower-party] ${entry.hostDisplayName} + ${outcome.helper.name}: этаж ${outcome.floor}, ${outcome.fight.won ? 'победа' : 'поражение'}`,
            );
            await wait(fightDurationMs(outcome.fight.turns.length, outcome.firstConquer));
            if (outcome.levelUp) {
              emitEvent('hero:level-up', {
                userId: entry.hostTwitchId,
                username: entry.hostDisplayName,
                heroId: outcome.heroId,
                fromLevel: outcome.level,
                newLevel: outcome.levelUp,
              });
            }
            await checkHostAch();
            await checkHelperAch();
          }
          await entry.announce(outcome);
        }
      } catch (error) {
        console.error(`[tower] ${entryDisplayName(entry)}: ошибка боя`, error);
      }
      await wait(TOWER_CONFIG.GAP_MS);
    }
  } finally {
    running = false;
    currentTwitchId = null;
  }
};
