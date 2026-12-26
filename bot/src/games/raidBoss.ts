// Рейд-босс: окно вступления, бой и выплаты. Правила и числа живут в shared/raidBoss.ts; здесь одно
// состояние в памяти (босс за раз), пачки ударов на оверлей по таймеру и запись наград. Если бот
// перезапустится посреди боя, награды не выплачиваются: бой просто пропадает.
import { getHeroById, HEROES } from '../../../shared/heroes';
import { applyBattleCoinsBonus, applyHeroXpBonus } from '../../../shared/passives';
import {
  batchRaidBossHits,
  getRaidBossModifier,
  isSmallSquadCount,
  pickRaidBoss,
  pickRaidBossLevelUps,
  RAID_BOSS_CONFIG,
  raidBossGains,
  raidBossPot,
  raidBossRewards,
  rollRaidBossPower,
  simulateRaidBoss,
  type RaidBossFight,
  type RaidBossGain,
  type RaidBossModifierId,
  type RaidBossReward,
  type RaidBossSourceKind,
} from '../../../shared/raidBoss';
import { getCachedRaidBossModifier } from './raidBossSettings';
import type { RaidBossSyncPayload } from '../../../shared/events';
import type { Lang } from '../../../shared/i18n';
import { rarestUnlocked, type UnlockedAchievement } from '../../../shared/achievements';
import { applyHeroXp } from '../../../shared/tower';
import { config } from '../core/config';
import { prisma } from '../core/db';
import { nextFightId } from '../core/fightId';
import { language, messages } from '../core/language';
import { emitEvent } from '../core/socket';
import { collectAchievements, showAchievement } from '../economy/achievements';
import { getActiveHero, invalidateActiveHeroCache } from '../economy/heroes';
import { awardBonusXp } from '../economy/viewers';

type Participant = { viewerId: number; twitchId: string; name: string; heroId: string; level: number; ascension?: number; skin?: string };

type Session = {
  id: number;
  bossId: string;
  bossName: string;
  source: { kind: RaidBossSourceKind; by: string | null };
  lang: Lang;
  phase: 'joining' | 'fighting';
  joinStartedAt: number;
  fightStartedAt: number | null;
  maxHp: number;
  bossHp: number;
  participants: Participant[];
  joined: Set<string>;
  onCancelled?: () => Promise<void> | void;
  // Бой состоялся (набралось достаточно бойцов): например, засчитать награду за баллы
  onFought?: () => Promise<void> | void;
  // Кто вызвал босса наградой за баллы: ему идёт ачивка «призыватель», если бой состоялся
  summoner?: { viewerId: number; twitchId: string; username: string };
  // Стример остановил босса: выплат нет, как если бы он ушёл
  cancelled: boolean;
  // Сила босса (множитель HP), бросается при вызове
  power: number;
  // Ручной модификатор боя, зафиксированный в момент вызова
  modifier: RaidBossModifierId;
  // Включился ли авто-бафф малого отряда (известен после закрытия окна вступления)
  smallSquad: boolean;
  // Аура танков в отряде (0..0.15)
  tankAura: number;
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

// Снимок текущего боя для оверлея, открытого или перезагруженного посреди вступления/драки
export const getRaidBossState = (): RaidBossSyncPayload => {
  const session = current;
  if (!session || session.cancelled) return null;
  const startedAt = session.phase === 'fighting' ? (session.fightStartedAt ?? session.joinStartedAt) : session.joinStartedAt;
  return {
    id: session.id,
    boss: { id: session.bossId, name: session.bossName },
    source: session.source,
    phase: session.phase,
    joinMs: RAID_BOSS_CONFIG.JOIN_WINDOW_MS,
    fightMs: RAID_BOSS_CONFIG.FIGHT_MS,
    elapsedMs: Math.max(0, Date.now() - startedAt),
    fighters: session.participants.slice(0, RAID_BOSS_CONFIG.SHOWN_HEROES).map((p) => ({
      userId: p.twitchId,
      displayName: p.name,
      heroId: p.heroId,
      ...(p.skin ? { skin: p.skin } : {}),
    })),
    count: session.participants.length,
    maxHp: session.maxHp,
    bossHp: session.bossHp,
    lang: session.lang,
    ...(session.modifier !== 'none' ? { modifier: session.modifier } : {}),
    ...(session.phase === 'fighting' && session.smallSquad ? { smallSquad: true } : {}),
    ...(session.phase === 'fighting' && session.tankAura > 0 ? { tankAura: session.tankAura } : {}),
  };
};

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
  onFought?: () => Promise<void> | void;
  summoner?: Session['summoner'];
  // Явный модификатор (если не задан — берётся текущий из настроек)
  modifier?: RaidBossModifierId;
  // Проверка без выплат и без чата: на арену выходят придуманные бойцы. Нужна эмулятору и админке
  test?: { fighters: number };
};

export type StartRaidBossResult = { status: 'started'; bossName: string } | { status: 'busy' };

export const startRaidBoss = (options: StartRaidBossOptions): StartRaidBossResult => {
  if (current) return { status: 'busy' };
  const boss = pickRaidBoss();
  const lang = language();
  const modifier = options.modifier ?? getCachedRaidBossModifier();
  const session: Session = {
    id: nextFightId(),
    bossId: boss.id,
    bossName: boss.name,
    source: options.source,
    lang,
    phase: 'joining',
    joinStartedAt: Date.now(),
    fightStartedAt: null,
    maxHp: 0,
    bossHp: 0,
    participants: [],
    joined: new Set(),
    test: options.test !== undefined,
    cancelled: false,
    power: rollRaidBossPower(),
    modifier,
    smallSquad: false,
    tankAura: 0,
    ...(options.onCancelled ? { onCancelled: options.onCancelled } : {}),
    ...(options.onFought ? { onFought: options.onFought } : {}),
    ...(options.summoner ? { summoner: options.summoner } : {}),
  };
  current = session;

  emitEvent('raid-boss:start', {
    id: session.id,
    boss: { id: boss.id, name: boss.name },
    source: options.source,
    joinMs: RAID_BOSS_CONFIG.JOIN_WINDOW_MS,
    fightMs: RAID_BOSS_CONFIG.FIGHT_MS,
    lang,
    ...(modifier !== 'none' ? { modifier } : {}),
  });
  const mod = getRaidBossModifier(modifier);
  const modifierLabel = modifier !== 'none' ? `${mod.title[lang]}: ${mod.shortEffect[lang]}` : null;
  console.log(
    `[raid-boss] ${boss.name}: окно вступления открыто (${options.source.kind}${modifier !== 'none' ? `, ${modifier}` : ''})`,
  );
  void sayQuietly(
    messages().raidBoss.appeared(
      options.source.kind,
      options.source.by,
      boss.name,
      RAID_BOSS_CONFIG.JOIN_WINDOW_MS / 1000,
      config.prefix,
      modifierLabel,
    ),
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
      session.participants.push({ viewerId: -1, twitchId: `test-${index}`, name, heroId: hero.id, level: 1 });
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
    const active = await getActiveHero(viewer.id);
    if (current !== session || session.phase !== 'joining') {
      session.joined.delete(viewer.twitchId);
      return 'closed';
    }
    session.participants.push({
      viewerId: viewer.id,
      twitchId: viewer.twitchId,
      name: displayName,
      heroId: active.heroId,
      level: active.level,
      ascension: active.ascension,
      skin: active.skin,
    });
    emitEvent('raid-boss:join', {
      id: session.id,
      userId: viewer.twitchId,
      displayName,
      heroId: active.heroId,
      skin: active.skin,
      count: session.participants.length,
    });
    return 'joined';
  } catch (error) {
    session.joined.delete(viewer.twitchId);
    throw error;
  }
};

// Босс ушёл без боя: вступило мало или стример его остановил. Баллы за награду возвращаются
const dismiss = async (session: Session, why: string): Promise<void> => {
  emitEvent('raid-boss:end', {
    id: session.id,
    outcome: 'cancelled',
    bossHp: 0,
    maxHp: 0,
    pot: 0,
    count: session.participants.length,
    lastHit: null,
    top: [],
  });
  console.log(`[raid-boss] ${session.bossName}: ${why}`);
  if (current === session) current = null;
  await sayQuietly(messages().raidBoss.cancelled(session.bossName), session);
  try {
    await session.onCancelled?.();
  } catch (error) {
    console.error('[raid-boss] возврат награды не удался:', error);
  }
};

// Остановить босса, пока он ждёт или бьётся. false - на арене никого нет
export const cancelRaidBoss = (): boolean => {
  const session = current;
  if (!session || session.cancelled) return false;
  session.cancelled = true;
  // В бою остановка заметна со следующей пачки ударов (playHits), в окне вступления - сразу
  if (session.phase === 'joining') void dismiss(session, 'остановлен стримером');
  return true;
};

const closeWindow = async (session: Session): Promise<void> => {
  // Остановленный в окне вступления босс уже ушёл
  if (current !== session) return;
  const count = session.participants.length;
  if (count < RAID_BOSS_CONFIG.MIN_PARTICIPANTS) {
    await dismiss(session, `вступило ${count}, босс ушёл`);
    return;
  }

  session.phase = 'fighting';
  try {
    await session.onFought?.();
  } catch (error) {
    console.error('[raid-boss] подтверждение награды не удалось:', error);
  }
  const fight = simulateRaidBoss(
    session.participants.map((p) => ({
      id: p.twitchId,
      heroId: p.heroId,
      level: p.level,
      ...(p.ascension ? { ascension: p.ascension } : {}),
    })),
    Math.random,
    session.power,
    session.modifier,
  );
  session.fightStartedAt = Date.now();
  session.maxHp = fight.maxHp;
  session.bossHp = fight.maxHp;
  session.smallSquad = isSmallSquadCount(count);
  session.tankAura = fight.tankAura;
  // Таймер на экране всегда полный: по укороченному времени зрители поняли бы исход заранее
  emitEvent('raid-boss:fight', {
    id: session.id,
    maxHp: fight.maxHp,
    fightMs: RAID_BOSS_CONFIG.FIGHT_MS,
    count,
    ...(session.modifier !== 'none' ? { modifier: session.modifier } : {}),
    ...(session.smallSquad ? { smallSquad: true } : {}),
    ...(session.tankAura > 0 ? { tankAura: session.tankAura } : {}),
  });
  console.log(
    `[raid-boss] ${session.bossName}: ${count} бойцов, HP ${fight.maxHp}, ${fight.won ? 'победа' : 'поражение'}${session.smallSquad ? ' [small-squad]' : ''}${session.modifier !== 'none' ? ` [${session.modifier}]` : ''}`,
  );

  await playHits(session, fight);
  if (!session.cancelled) await wait(Math.max(0, fight.durationMs - lastBatchStart(fight)));
  // Остановили посреди боя: награды нет ни у кого, баллы вернутся
  if (session.cancelled) {
    await dismiss(session, 'остановлен стримером посреди боя');
    return;
  }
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
    if (session.cancelled) return;
    await wait(Math.max(0, startedAt + batch.atMs - Date.now()));
    const hits: { userId: string; damage: number; crit: boolean; at: number; proc?: NonNullable<typeof batch.hits[number]['proc']> }[] = [];
    let crowdHits = 0;
    let crowdDamage = 0;
    for (const hit of batch.hits) {
      const fighter = session.participants[hit.fighter];
      if (!fighter) continue;
      if (hit.fighter < RAID_BOSS_CONFIG.SHOWN_HEROES) {
        hits.push({
          userId: fighter.twitchId,
          damage: hit.damage,
          crit: hit.crit,
          at: hit.at,
          ...(hit.proc ? { proc: hit.proc } : {}),
        });
      } else {
        crowdHits += 1;
        crowdDamage += hit.damage;
      }
    }
    session.bossHp = batch.bossHp;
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
  gain: RaidBossGain,
  won: boolean,
): Promise<{ hero: { from: number; to: number } | null; userLevelUp: { from: number; to: number; xp: number } | null }> => {
  const hero = await prisma.$transaction(async (tx) => {
    await tx.viewer.update({
      where: { id: participant.viewerId },
      data: {
        bossFights: { increment: gain.fights },
        bossWins: { increment: gain.wins },
        bossFirstBloods: { increment: gain.firstBloods },
        bossLastHits: { increment: gain.lastHits },
        bossMvps: { increment: gain.mvps },
        bossCrits: { increment: gain.crits },
        bossSmallWins: { increment: gain.smallWins },
      },
    });
    const finalCoins = applyBattleCoinsBonus(participant.heroId, reward.coins);
    if (finalCoins > 0) {
      await tx.viewer.update({ where: { id: participant.viewerId }, data: { coins: { increment: finalCoins } } });
      await tx.coinHistory.create({
        data: {
          viewerId: participant.viewerId,
          amount: finalCoins,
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
    const finalHeroXp = applyHeroXpBonus(participant.heroId, reward.heroXp);
    const grown = applyHeroXp(row.level, row.xp, finalHeroXp, getHeroById(participant.heroId).maxLevel);
    await tx.viewerHero.update({ where: { id: row.id }, data: { level: grown.level, xp: grown.xp } });
    if (grown.levelsGained > 0) invalidateActiveHeroCache(participant.viewerId);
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
    const rewards = raidBossRewards(fight.stats, fight.won, fight.lastHit, session.modifier);
    const gains = raidBossGains(fight);
    const pot = raidBossPot(count, session.modifier);

    const levelUps: { participant: Participant; hero: { from: number; to: number } | null; user: { from: number; to: number; xp: number } | null }[] = [];
    // Ачивки: снимок счётчиков до выплаты и сверка после. Показываются в конце, не больше двух самых редких
    const unlocked: { who: { twitchId: string; username: string }; achievement: UnlockedAchievement }[] = [];
    const watch = async (who: { viewerId: number; twitchId: string; username: string }) => {
      const collect = await collectAchievements(who);
      return async () => {
        for (const achievement of await collect()) unlocked.push({ who, achievement });
      };
    };
    for (const [index, participant] of participants.entries()) {
      const reward = rewards[index];
      const gain = gains[index];
      if (!reward || !gain || session.test) continue;
      try {
        const check = await watch({ viewerId: participant.viewerId, twitchId: participant.twitchId, username: participant.name });
        const done = await pay(session, participant, reward, gain, fight.won);
        levelUps.push({ participant, hero: done.hero, user: done.userLevelUp });
        await check();
      } catch (error) {
        console.error(`[raid-boss] награда ${participant.name} не выплачена:`, error);
      }
    }
    // Вызвавший босса получает счётчик «призыватель», даже если сам в бой не вступил
    const { summoner } = session;
    if (summoner && !session.test) {
      try {
        const check = await watch({ viewerId: summoner.viewerId, twitchId: summoner.twitchId, username: summoner.username });
        await prisma.viewer.update({ where: { id: summoner.viewerId }, data: { bossSummons: { increment: 1 } } });
        await check();
      } catch (error) {
        console.error(`[raid-boss] счётчик призывателя ${summoner.username} не обновлён:`, error);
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
    const mvpUserId = top[0]?.userId ?? null;
    const heroLevelUps = pickRaidBossLevelUps(
      levelUps.flatMap((entry) =>
        entry.hero && entry.hero.to > entry.hero.from
          ? [{ userId: entry.participant.twitchId, to: entry.hero.to, participant: entry.participant, hero: entry.hero }]
          : [],
      ),
      RAID_BOSS_CONFIG.LEVEL_UP_ALERTS,
      mvpUserId,
    );
    for (const entry of heroLevelUps) {
      emitEvent('hero:level-up', {
        userId: entry.participant.twitchId,
        username: entry.participant.name,
        heroId: entry.participant.heroId,
        fromLevel: entry.hero.from,
        newLevel: entry.hero.to,
      });
    }
    const userLevelUps = pickRaidBossLevelUps(
      levelUps.flatMap((entry) =>
        entry.user
          ? [{ userId: entry.participant.twitchId, to: entry.user.to, participant: entry.participant, hero: entry.hero, user: entry.user }]
          : [],
      ),
      RAID_BOSS_CONFIG.LEVEL_UP_ALERTS,
      mvpUserId,
    );
    for (const entry of userLevelUps) {
      emitEvent('user:level-up', {
        userId: entry.participant.twitchId,
        username: entry.participant.name,
        newLevel: entry.user.to,
        fromLevel: entry.user.from,
        xp: entry.user.xp,
        heroId: entry.participant.heroId,
        heroLevel: entry.hero?.to ?? 1,
      });
    }
    const shown = rarestUnlocked(
      unlocked.map((entry) => ({ ...entry, rarity: entry.achievement.rarity })),
      RAID_BOSS_CONFIG.ACHIEVEMENT_ALERTS,
    );
    let prevUserId: string | null = null;
    for (const entry of shown) {
      // Ачивки одного зрителя отправляем подряд, чтобы оверлей склеил их в одну карточку
      if (prevUserId !== null && prevUserId !== entry.who.twitchId) await wait(RAID_BOSS_CONFIG.ACHIEVEMENT_GAP_MS);
      showAchievement(entry.who, entry.achievement);
      prevUserId = entry.who.twitchId;
    }
  } finally {
    if (current === session) current = null;
  }
};
