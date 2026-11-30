// Рейд-босс: окно вступления, бой и выплаты. Правила и числа живут в shared/raidBoss.ts; здесь одно
// состояние в памяти (босс за раз), пачки ударов на оверлей по таймеру и запись наград. Если бот
// перезапустится посреди боя, награды не выплачиваются: бой просто пропадает.
import { getHeroById, HEROES } from '../../../shared/heroes';
import {
  batchRaidBossHits,
  pickRaidBoss,
  RAID_BOSS_CONFIG,
  raidBossPot,
  raidBossRewards,
  simulateRaidBoss,
  type RaidBossFight,
  type RaidBossReward,
  type RaidBossSourceKind,
} from '../../../shared/raidBoss';
import { applyHeroXp } from '../../../shared/tower';
import { config } from '../core/config';
import { prisma } from '../core/db';
import { nextFightId } from '../core/fightId';
import { language, messages } from '../core/language';
import { emitEvent } from '../core/socket';
import { getActiveHeroId } from '../economy/heroes';
import { awardBonusXp } from '../economy/viewers';

type Participant = { viewerId: number; twitchId: string; name: string; heroId: string };

type Session = {
  id: number;
  bossId: string;
  bossName: string;
  phase: 'joining' | 'fighting';
  participants: Participant[];
  joined: Set<string>;
  onCancelled?: () => Promise<void> | void;
  // Проверка: ни чата, ни выплат, бойцы придуманные
  test: boolean;
};

type Deps = {
  // Сообщение в чат (не ответ на команду)
  say: (text: string) => Promise<void>;
};

let deps: Deps = { say: async () => {} };
let current: Session | null = null;

// Бот подставляет чат при запуске; без него босс работает молча (тесты, dev без чата)
export const configureRaidBoss = (next: Deps): void => {
  deps = next;
};

export const isRaidBossActive = (): boolean => current !== null;

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const sayQuietly = async (text: string, session: Session): Promise<void> => {
  if (session.test) return;
  try {
    await deps.say(text);
  } catch (error) {
    console.error('[raid-boss] сообщение в чат не отправлено:', error);
  }
};

export type StartRaidBossOptions = {
  source: { kind: RaidBossSourceKind; by: string | null };
  // Босс не проснулся (вступило слишком мало): например, вернуть баллы за награду
  onCancelled?: () => Promise<void> | void;
  // Проверка без выплат и без чата: на арену выходят придуманные бойцы. Нужна эмулятору и админке
  test?: { fighters: number };
};

export type StartRaidBossResult = { status: 'started'; bossName: string } | { status: 'busy' };

export const startRaidBoss = (options: StartRaidBossOptions): StartRaidBossResult => {
  if (current) return { status: 'busy' };
  const boss = pickRaidBoss();
  const session: Session = {
    id: nextFightId(),
    bossId: boss.id,
    bossName: boss.name,
    phase: 'joining',
    participants: [],
    joined: new Set(),
    test: options.test !== undefined,
    ...(options.onCancelled ? { onCancelled: options.onCancelled } : {}),
  };
  current = session;

  emitEvent('raid-boss:start', {
    id: session.id,
    boss: { id: boss.id, name: boss.name },
    source: options.source,
    joinMs: RAID_BOSS_CONFIG.JOIN_WINDOW_MS,
    fightMs: RAID_BOSS_CONFIG.FIGHT_MS,
    lang: language(),
  });
  console.log(`[raid-boss] ${boss.name}: окно вступления открыто (${options.source.kind})`);
  void sayQuietly(
    messages().raidBoss.appeared(options.source.kind, options.source.by, boss.name, RAID_BOSS_CONFIG.JOIN_WINDOW_MS / 1000, config.prefix),
    session,
  );
  if (options.test) scheduleTestFighters(session, options.test.fighters);

  setTimeout(() => {
    void closeWindow(session).catch((error: unknown) => {
      console.error('[raid-boss] бой оборвался:', error);
      if (current === session) current = null;
    });
  }, RAID_BOSS_CONFIG.JOIN_WINDOW_MS);
  return { status: 'started', bossName: boss.name };
};

const TEST_NAMES = ['Fox', 'Lynx', 'Wolf', 'Otter', 'Raven', 'Badger', 'Heron', 'Stoat', 'Marten', 'Ibex', 'Moose', 'Quail'];

// Придуманные бойцы заходят по одному за окно вступления: на оверлее видно, как собирается отряд
const scheduleTestFighters = (session: Session, fighters: number): void => {
  const span = RAID_BOSS_CONFIG.JOIN_WINDOW_MS - 3000;
  for (let index = 0; index < fighters; index += 1) {
    setTimeout(() => {
      if (current !== session || session.phase !== 'joining') return;
      const name = `${TEST_NAMES[index % TEST_NAMES.length] ?? 'Test'}${index >= TEST_NAMES.length ? index : ''}`;
      const hero = HEROES[index % HEROES.length];
      if (!hero) return;
      session.participants.push({ viewerId: -1, twitchId: `test-${index}`, name, heroId: hero.id });
      session.joined.add(`test-${index}`);
      emitEvent('raid-boss:join', {
        id: session.id,
        userId: `test-${index}`,
        displayName: name,
        heroId: hero.id,
        count: session.participants.length,
      });
    }, 600 + (span * index) / Math.max(1, fighters));
  }
};

export type JoinRaidBossResult = 'joined' | 'already' | 'closed';

// Вступить в бой: герой берётся тот, что выбран сейчас. Повтор команды молча игнорируется
export const joinRaidBoss = async (
  viewer: { id: number; twitchId: string },
  displayName: string,
): Promise<JoinRaidBossResult> => {
  const session = current;
  if (!session || session.phase !== 'joining') return 'closed';
  if (session.joined.has(viewer.twitchId)) return 'already';
  // Занимаем место до await: две команды подряд не должны пройти обе
  session.joined.add(viewer.twitchId);
  try {
    const heroId = await getActiveHeroId(viewer.id);
    if (current !== session || session.phase !== 'joining') {
      session.joined.delete(viewer.twitchId);
      return 'closed';
    }
    session.participants.push({ viewerId: viewer.id, twitchId: viewer.twitchId, name: displayName, heroId });
    emitEvent('raid-boss:join', {
      id: session.id,
      userId: viewer.twitchId,
      displayName,
      heroId,
      count: session.participants.length,
    });
    return 'joined';
  } catch (error) {
    session.joined.delete(viewer.twitchId);
    throw error;
  }
};

const closeWindow = async (session: Session): Promise<void> => {
  const count = session.participants.length;
  if (count < RAID_BOSS_CONFIG.MIN_PARTICIPANTS) {
    emitEvent('raid-boss:end', {
      id: session.id,
      outcome: 'cancelled',
      bossHp: 0,
      maxHp: 0,
      pot: 0,
      count,
      lastHit: null,
      top: [],
    });
    console.log(`[raid-boss] ${session.bossName}: вступило ${count}, босс ушёл`);
    current = null;
    await sayQuietly(messages().raidBoss.cancelled(session.bossName), session);
    await session.onCancelled?.();
    return;
  }

  session.phase = 'fighting';
  const fight = simulateRaidBoss(session.participants.map((p) => ({ id: p.twitchId, heroId: p.heroId })));
  // Таймер на экране всегда полный: по укороченному времени зрители поняли бы исход заранее
  emitEvent('raid-boss:fight', { id: session.id, maxHp: fight.maxHp, fightMs: RAID_BOSS_CONFIG.FIGHT_MS, count });
  console.log(`[raid-boss] ${session.bossName}: ${count} бойцов, HP ${fight.maxHp}, ${fight.won ? 'победа' : 'поражение'}`);

  await playHits(session, fight);
  await wait(Math.max(0, fight.durationMs - lastBatchStart(fight)));
  await settle(session, fight);
};

const lastBatchStart = (fight: RaidBossFight): number => {
  const batches = batchRaidBossHits(fight);
  return batches[batches.length - 1]?.atMs ?? 0;
};

// Пачки по секунде: герои из SHOWN_HEROES по отдельности, остальные одной суммой
const playHits = async (session: Session, fight: RaidBossFight): Promise<void> => {
  const startedAt = Date.now();
  for (const batch of batchRaidBossHits(fight)) {
    await wait(Math.max(0, startedAt + batch.atMs - Date.now()));
    const hits: { userId: string; damage: number; crit: boolean; at: number }[] = [];
    let crowdHits = 0;
    let crowdDamage = 0;
    for (const hit of batch.hits) {
      const fighter = session.participants[hit.fighter];
      if (!fighter) continue;
      if (hit.fighter < RAID_BOSS_CONFIG.SHOWN_HEROES) {
        hits.push({ userId: fighter.twitchId, damage: hit.damage, crit: hit.crit, at: hit.at });
      } else {
        crowdHits += 1;
        crowdDamage += hit.damage;
      }
    }
    emitEvent('raid-boss:hits', {
      id: session.id,
      atMs: batch.atMs,
      hits,
      crowd: crowdHits > 0 ? { hits: crowdHits, damage: crowdDamage } : null,
      bossHp: batch.bossHp,
    });
  }
};

const pay = async (
  session: Session,
  participant: Participant,
  reward: RaidBossReward,
  won: boolean,
): Promise<{ hero: { from: number; to: number } | null; userLevelUp: { from: number; to: number; xp: number } | null }> => {
  const hero = await prisma.$transaction(async (tx) => {
    if (reward.coins > 0) {
      await tx.viewer.update({ where: { id: participant.viewerId }, data: { coins: { increment: reward.coins } } });
      await tx.coinHistory.create({
        data: {
          viewerId: participant.viewerId,
          amount: reward.coins,
          reason: 'RAID_BOSS',
          details: `${session.bossId} ${won ? 'win' : 'loss'}`,
        },
      });
    }
    // Опыт идёт настоящему герою зрителя, а не «первому уровню», с которым он дрался
    const row = await tx.viewerHero.findUnique({
      where: { viewerId_heroId: { viewerId: participant.viewerId, heroId: participant.heroId } },
    });
    if (!row) return null;
    const grown = applyHeroXp(row.level, row.xp, reward.heroXp, getHeroById(participant.heroId).maxLevel);
    await tx.viewerHero.update({ where: { id: row.id }, data: { level: grown.level, xp: grown.xp } });
    return { from: row.level, to: grown.level };
  });
  const award = await awardBonusXp(participant.viewerId, reward.viewerXp);
  return {
    hero,
    userLevelUp: award.leveledUp ? { from: award.fromLvl, to: award.lvl, xp: award.totalXp } : null,
  };
};

const settle = async (session: Session, fight: RaidBossFight): Promise<void> => {
  try {
    const { participants } = session;
    const count = participants.length;
    const rewards = raidBossRewards(fight.stats, fight.won, fight.lastHit);
    const pot = raidBossPot(count);

    const levelUps: { participant: Participant; hero: { from: number; to: number } | null; user: { from: number; to: number; xp: number } | null }[] = [];
    for (const [index, participant] of participants.entries()) {
      const reward = rewards[index];
      if (!reward || session.test) continue;
      try {
        const done = await pay(session, participant, reward, fight.won);
        levelUps.push({ participant, hero: done.hero, user: done.userLevelUp });
      } catch (error) {
        console.error(`[raid-boss] награда ${participant.name} не выплачена:`, error);
      }
    }

    const top = fight.stats
      .map((own, index) => ({ own, participant: participants[index] }))
      .filter((entry): entry is { own: typeof entry.own; participant: Participant } => entry.participant !== undefined && entry.own.hits > 0)
      .sort((a, b) => b.own.damage - a.own.damage)
      .slice(0, 3)
      .map(({ own, participant }) => ({
        userId: participant.twitchId,
        displayName: participant.name,
        damage: own.damage,
        hits: own.hits,
      }));
    const last = fight.lastHit === null ? undefined : participants[fight.lastHit];
    const finalHp = fight.hits[fight.hits.length - 1]?.bossHp ?? fight.maxHp;

    emitEvent('raid-boss:end', {
      id: session.id,
      outcome: fight.won ? 'won' : 'lost',
      bossHp: finalHp,
      maxHp: fight.maxHp,
      pot,
      count,
      lastHit: last ? { userId: last.twitchId, displayName: last.name } : null,
      top,
    });

    // Итог держится на экране, и только потом чат и наклейки повышений: они не должны лечь поверх финала
    await wait(RAID_BOSS_CONFIG.END_SHOW_MS);
    const t = messages().raidBoss;
    await sayQuietly(
      fight.won
        ? t.won(session.bossName, count, pot, last?.name ?? null, top[0]?.displayName ?? null, top[0]?.damage ?? 0)
        : t.lost(session.bossName, count, rewards[0]?.coins ?? 0),
      session,
    );
    for (const entry of levelUps) {
      const { participant } = entry;
      if (entry.hero && entry.hero.to > entry.hero.from) {
        emitEvent('hero:level-up', {
          userId: participant.twitchId,
          username: participant.name,
          heroId: participant.heroId,
          fromLevel: entry.hero.from,
          newLevel: entry.hero.to,
        });
      }
      if (entry.user) {
        emitEvent('user:level-up', {
          userId: participant.twitchId,
          username: participant.name,
          newLevel: entry.user.to,
          fromLevel: entry.user.from,
          xp: entry.user.xp,
          heroId: participant.heroId,
          heroLevel: entry.hero?.to ?? 1,
        });
      }
    }
  } finally {
    if (current === session) current = null;
  }
};
