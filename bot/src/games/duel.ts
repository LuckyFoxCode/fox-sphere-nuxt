// Дуэли: вызов зрителя на 50 монет и бой с ботом. Правила и числа живут в shared/duel.ts; здесь открытые
// вызовы в памяти, перевод монет одной транзакцией и запись статистики. Открытые вызовы при перезапуске
// пропадают, монеты в них ещё не списаны, поэтому терять нечего.
import type { TowerFightPayload } from '../../../shared/events';
import { getHeroById, resolveHeroSkinKey } from '../../../shared/heroes';
import {
  botFightMoney,
  botFightXp,
  botLevel,
  botFightsLeft,
  countsForStats,
  DUEL_CONFIG,
  duelPot,
  isDuelableLogin,
  nextBotStreak,
  simulateBotDuel,
  simulateDuel,
  type DuelFight,
  type DuelTarget,
} from '../../../shared/duel';
import { applyHeroXp, dayKey, fightDurationMs } from '../../../shared/tower';
import { prisma } from '../core/db';
import { nextFightId } from '../core/fightId';
import { clearPendingInvite, isViewerInPendingInvite, registerPendingInvite } from '../core/pendingInvite';
import { emitEvent } from '../core/socket';
import { bumpBank, showBank } from '../economy/bank';
import { getActiveHero } from '../economy/heroes';

type Side = { viewerId: number; twitchId: string; name: string };

type Challenge = {
  inviteId: number;
  challenger: Side & { heroId: string; level: number; skin: string; ascension: number };
  opponent: Side;
  // Сообщение в чат, когда вызов сгорел
  onExpire: (opponentName: string) => Promise<void>;
  timer: ReturnType<typeof setTimeout>;
};

const byChallenger = new Map<string, Challenge>();
const byOpponent = new Map<string, Challenge>();

const heroOf = async (viewerId: number): Promise<{ heroId: string; level: number; skin: string; ascension: number }> => {
  const active = await getActiveHero(viewerId);
  return { heroId: active.heroId, level: active.level, skin: active.skin, ascension: active.ascension };
};

// Ник зрителя без регистра: SQLite ищет `contains` без учёта регистра для ASCII, точное совпадение досчитываем здесь
const findViewerByLogin = async (login: string): Promise<{ id: number; twitchId: string; username: string; coins: number } | null> => {
  const rows = await prisma.viewer.findMany({
    where: { username: { contains: login } },
    select: { id: true, twitchId: true, username: true, coins: true },
  });
  return rows.find((row) => row.username.toLowerCase() === login) ?? null;
};

const isBusy = (twitchId: string): boolean =>
  byChallenger.has(twitchId) || byOpponent.has(twitchId) || isViewerInPendingInvite(twitchId);

const close = (challenge: Challenge): void => {
  clearTimeout(challenge.timer);
  byChallenger.delete(challenge.challenger.twitchId);
  byOpponent.delete(challenge.opponent.twitchId);
  clearPendingInvite(challenge.inviteId);
};

export type OpenResult =
  | { status: 'busy' }
  | { status: 'not-found' }
  | { status: 'cannot' }
  | { status: 'opponent-busy'; opponent: string }
  | { status: 'not-enough'; have: number }
  | { status: 'opponent-broke'; opponent: string }
  | { status: 'opened'; opponent: string; hero: string; level: number; ascension: number };

// Вызов ничего не списывает: монеты проверяются заново при принятии, за минуту их можно потратить
export const openChallenge = async (
  viewer: { id: number; twitchId: string; coins: number },
  displayName: string,
  target: Extract<DuelTarget, { kind: 'viewer' }>,
  onExpire: (opponentName: string) => Promise<void>,
  prefix = '!',
): Promise<OpenResult> => {
  if (isBusy(viewer.twitchId)) return { status: 'busy' };
  if (!isDuelableLogin(target.login, displayName)) return { status: 'cannot' };
  const opponent = await findViewerByLogin(target.login);
  if (!opponent) return { status: 'not-found' };
  if (opponent.id === viewer.id) return { status: 'cannot' };
  if (isBusy(opponent.twitchId)) return { status: 'opponent-busy', opponent: opponent.username };

  const own = await prisma.viewer.findUniqueOrThrow({ where: { id: viewer.id }, select: { coins: true } });
  if (own.coins < DUEL_CONFIG.STAKE) return { status: 'not-enough', have: own.coins };
  if (opponent.coins < DUEL_CONFIG.STAKE) return { status: 'opponent-broke', opponent: opponent.username };

  // Герой вызывающего фиксируется сейчас: сменить его за минуту ожидания нельзя
  const hero = await heroOf(viewer.id);
  const inviteId = registerPendingInvite({
    kind: 'duel',
    fromTwitchId: viewer.twitchId,
    from: displayName,
    toTwitchId: opponent.twitchId,
    to: opponent.username,
    durationMs: DUEL_CONFIG.CHALLENGE_TTL_MS,
    command: `${prefix}accept`,
  });
  const challenge: Challenge = {
    inviteId,
    challenger: { viewerId: viewer.id, twitchId: viewer.twitchId, name: displayName, ...hero },
    opponent: { viewerId: opponent.id, twitchId: opponent.twitchId, name: opponent.username },
    onExpire,
    timer: setTimeout(() => {
      close(challenge);
      void onExpire(opponent.username).catch((error: unknown) => console.error('[duel] сообщение о сгоревшем вызове не отправлено:', error));
    }, DUEL_CONFIG.CHALLENGE_TTL_MS),
  };
  byChallenger.set(challenge.challenger.twitchId, challenge);
  byOpponent.set(challenge.opponent.twitchId, challenge);
  return {
    status: 'opened',
    opponent: opponent.username,
    hero: getHeroById(hero.heroId).name,
    level: hero.level,
    ascension: hero.ascension,
  };
};

// Кто вызвал этого зрителя: нужен до принятия, чтобы снять счётчики ачивок обоих до боя
export const peekChallenger = (opponentTwitchId: string): Side | null => {
  const challenger = byOpponent.get(opponentTwitchId)?.challenger;
  return challenger ? { viewerId: challenger.viewerId, twitchId: challenger.twitchId, name: challenger.name } : null;
};

// Отказ: вызов, адресованный этому зрителю, сгорает сразу
export const declineChallenge = (opponentTwitchId: string): { challenger: string; opponent: string } | null => {
  const challenge = byOpponent.get(opponentTwitchId);
  if (!challenge) return null;
  close(challenge);
  return { challenger: challenge.challenger.name, opponent: challenge.opponent.name };
};

export type DuelResult = {
  // Кто вызывал и кто принял: нужны оверлею, победитель и проигравший - для текста в чат
  challenger: Side & { heroId: string; level: number; skin: string; ascension: number };
  opponent: Side & { heroId: string; level: number; skin: string; ascension: number };
  winner: Side & { heroId: string; level: number; skin: string; ascension: number };
  loser: Side & { heroId: string; level: number; skin: string; ascension: number };
  pot: number;
  fight: DuelFight;
  // Бой пошёл в ачивки и серию (лимит на одну пару в сутки не выбран)
  counted: boolean;
};

export type AcceptOutcome =
  | { status: 'none' }
  | { status: 'broke'; who: string; stake: number; challenger: string }
  | ({ status: 'fought'; challengerId: number; opponentId: number } & DuelResult);

class BrokeError extends Error {
  constructor(readonly who: string) {
    super(`не хватает монет: ${who}`);
  }
}

// Принятие: списание ставок, победитель и выплата одной транзакцией. Герой принявшего берётся сейчас
export const acceptChallenge = async (opponentTwitchId: string): Promise<AcceptOutcome> => {
  const challenge = byOpponent.get(opponentTwitchId);
  if (!challenge) return { status: 'none' };
  close(challenge);

  const { challenger, opponent } = challenge;
  const opponentHero = await heroOf(opponent.viewerId);
  const fight = simulateDuel(
    { heroId: challenger.heroId, level: challenger.level, ascension: challenger.ascension },
    opponentHero,
  );
  const challengerWon = fight.winner === 'challenger';
  const stake = DUEL_CONFIG.STAKE;
  const pot = duelPot();
  const winner = challengerWon ? challenger : { ...opponent, ...opponentHero };
  const loser = challengerWon ? { ...opponent, ...opponentHero } : challenger;
  const day = dayKey();
  const stronger = winner.level < loser.level;

  try {
    const counted = await prisma.$transaction(async (tx) => {
      for (const side of [challenger, opponent]) {
        const debited = await tx.viewer.updateMany({
          where: { id: side.viewerId, coins: { gte: stake } },
          data: { coins: { decrement: stake } },
        });
        if (debited.count === 0) throw new BrokeError(side.name);
        await tx.coinHistory.create({
          data: { viewerId: side.viewerId, amount: -stake, reason: 'DUEL_STAKE', details: `vs ${side === challenger ? opponent.name : challenger.name}` },
        });
      }
      await tx.viewer.update({ where: { id: winner.viewerId }, data: { coins: { increment: pot } } });
      await tx.coinHistory.create({
        data: { viewerId: winner.viewerId, amount: pot, reason: 'DUEL_WIN', details: `vs ${loser.name}` },
      });

      const pairFights = await tx.duelLog.count({
        where: {
          day,
          counted: true,
          OR: [
            { winnerId: winner.viewerId, loserId: loser.viewerId },
            { winnerId: loser.viewerId, loserId: winner.viewerId },
          ],
        },
      });
      const counts = countsForStats(pairFights);
      await tx.duelLog.create({ data: { winnerId: winner.viewerId, loserId: loser.viewerId, day, counted: counts } });
      await tx.viewer.update({
        where: { id: winner.viewerId },
        data: counts
          ? { duelsPlayed: { increment: 1 }, duelWins: { increment: 1 }, ...(stronger ? { duelStrongerWins: { increment: 1 } } : {}) }
          : {},
      });
      await tx.viewer.update({
        where: { id: loser.viewerId },
        data: { duelLosses: { increment: 1 }, ...(counts ? { duelsPlayed: { increment: 1 } } : {}) },
      });
      return counts;
    });
    return {
      status: 'fought',
      challengerId: challenger.viewerId,
      opponentId: opponent.viewerId,
      challenger,
      opponent: { ...opponent, ...opponentHero },
      winner,
      loser,
      pot,
      fight,
      counted,
    };
  } catch (error) {
    if (error instanceof BrokeError) return { status: 'broke', who: error.who, stake, challenger: challenger.name };
    throw error;
  }
};

export type BotOutcome =
  | { status: 'no-fights' }
  | { status: 'broke'; have: number }
  | {
      status: 'fought';
      heroId: string;
      heroSkin: string;
      level: number;
      ascension: number;
      botHeroId: string;
      botLevel: number;
      won: boolean;
      streak: number;
      left: number;
      xp: number;
      // Новый уровень героя, если опыт его поднял
      levelUp: number | null;
      fight: DuelFight;
    };

// Бой с ботом: ставка списывается сразу, победа возвращает её, проигрыш уходит в банк рулетки
export const fightBot = async (viewerId: number): Promise<BotOutcome> => {
  const { heroId, level, skin: heroSkin, ascension } = await heroOf(viewerId);
  const today = dayKey();
  const stake = DUEL_CONFIG.STAKE;

  const result = await prisma.$transaction(async (tx): Promise<BotOutcome & { bank?: number }> => {
    const viewer = await tx.viewer.findUniqueOrThrow({ where: { id: viewerId } });
    const usedToday = viewer.botFightsDay === today ? viewer.botFightsUsed : 0;
    if (botFightsLeft(viewer.botFightsUsed, viewer.botFightsDay, today) <= 0) return { status: 'no-fights' };

    const debited = await tx.viewer.updateMany({
      where: { id: viewerId, coins: { gte: stake } },
      data: { coins: { decrement: stake } },
    });
    if (debited.count === 0) return { status: 'broke', have: viewer.coins };
    await tx.coinHistory.create({ data: { viewerId, amount: -stake, reason: 'DUEL_BOT_STAKE', details: `${heroId} L${level}` } });

    // Бот выходит в облике героя зрителя, но уровень у него по лестнице серии: оверлей покажет его с оттенком
    const botHeroId = heroId;
    const botLvl = botLevel(heroId, viewer.botStreak);
    const fight = simulateBotDuel({ heroId, level, ascension }, viewer.botStreak);
    const won = fight.winner === 'challenger';
    const money = botFightMoney(won);
    const streak = nextBotStreak(viewer.botStreak, won);

    if (money.refund > 0) {
      await tx.coinHistory.create({ data: { viewerId, amount: money.refund, reason: 'DUEL_BOT_REFUND', details: `bot ${botHeroId}` } });
    }
    const bank = money.toBank > 0 ? await bumpBank(tx, money.toBank) : undefined;

    // Опыт героя, как в башне: сам герой не тот, что дрался, только если зритель сменил его, но бой идёт им же
    const heroRow = await tx.viewerHero.findUniqueOrThrow({ where: { viewerId_heroId: { viewerId, heroId } } });
    const xp = botFightXp(won);
    const grown = applyHeroXp(heroRow.level, heroRow.xp, xp, getHeroById(heroId).maxLevel);
    await tx.viewerHero.update({ where: { id: heroRow.id }, data: { level: grown.level, xp: grown.xp } });

    await tx.viewer.update({
      where: { id: viewerId },
      data: {
        ...(money.refund > 0 ? { coins: { increment: money.refund } } : {}),
        botFightsUsed: usedToday + 1,
        botFightsDay: today,
        botStreak: streak,
        botBestStreak: Math.max(viewer.botBestStreak, streak),
        duelsPlayed: { increment: 1 },
        ...(won ? { botWins: { increment: 1 } } : {}),
      },
    });
    return {
      status: 'fought',
      heroId,
      heroSkin,
      level,
      ascension,
      botHeroId,
      botLevel: botLvl,
      won,
      streak,
      left: botFightsLeft(usedToday + 1, today, today),
      xp,
      levelUp: grown.levelsGained > 0 ? grown.level : null,
      fight,
      ...(bank !== undefined ? { bank } : {}),
    };
  });

  if (result.status === 'fought' && result.bank !== undefined) showBank(result.bank);
  return result;
};

// Оттенок бота: копия героя зрителя должна отличаться от оригинала
const BOT_TINT = 0xff9a9a;

type Fighter = { twitchId?: string; name: string; heroId: string; level: number; skin?: string; ascension?: number };

// Бой на оверлее: то же событие и тот же виджет, что у башни. Возвращает, сколько играет анимация,
// чтобы итог в чат пришёл после неё, а не поверх
export const showDuelFight = (mode: 'duel' | 'bot', challenger: Fighter & { twitchId: string }, opponent: Fighter, fight: DuelFight): number => {
  const payload: TowerFightPayload = {
    id: nextFightId(),
    mode,
    userId: challenger.twitchId,
    displayName: `${challenger.name} vs ${opponent.name}`,
    heroId: challenger.heroId,
    heroSkin: challenger.skin ?? resolveHeroSkinKey(challenger.heroId, challenger.level),
    ...(challenger.ascension ? { heroAscension: challenger.ascension } : {}),
    level: challenger.level,
    floor: 0,
    won: fight.winner === 'challenger',
    hero: { name: challenger.name, maxHp: fight.challengerMaxHp },
    enemy: {
      kind: 'hero',
      spriteId: opponent.skin ?? resolveHeroSkinKey(opponent.heroId, opponent.level),
      name: opponent.name,
      maxHp: fight.opponentMaxHp,
      tint: mode === 'bot' ? BOT_TINT : null,
      level: opponent.level,
      ...(opponent.ascension ? { ascension: opponent.ascension } : {}),
    },
    turns: fight.turns,
    bonus: '',
    queued: [],
  };
  emitEvent('tower:fight', payload);
  return fightDurationMs(fight.turns.length);
};

// Итог в чат после анимации; ошибка отправки не должна ронять бота
export const sayAfter = (ms: number, say: () => Promise<void>): void => {
  setTimeout(() => {
    void say().catch((error: unknown) => console.error('[duel] итог в чат не отправлен:', error));
  }, ms);
};
