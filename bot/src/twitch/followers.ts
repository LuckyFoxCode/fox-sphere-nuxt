import type { ApiClient } from '@twurple/api';
import type { BotFollowers } from '../../../shared/admin';
import { diffFollowers, toUtcDay, type TwitchFollowerRecord } from '../../../shared/followers';
import { config } from '../core/config';
import { prisma } from '../core/db';

const FOLLOWER_TTL = 6 * 60 * 60 * 1000; // фолловер остаётся фолловером надолго
const NON_FOLLOWER_TTL = 5 * 60 * 1000; // не-фолловер: перепроверяем, вдруг подписался

type Entry = { follower: boolean; until: number };

const LIST_TTL = 5 * 60 * 1000;
const SYNC_INTERVAL_MS = 30 * 60 * 1000;

// Загружает полный список фолловеров канала у Twitch. Бросает ошибку, если у токена нет права moderator:read:followers.
const fetchAllFollowers = (api: ApiClient): Promise<TwitchFollowerRecord[]> =>
  api.asUser(config.streamerId, async (ctx) => {
    const pages = ctx.channels.getChannelFollowersPaginated(config.streamerId);
    const followers = await pages.getAll();
    // Без права moderator:read:followers Twitch отдаёт только число: пустой список был бы неправдой
    if (followers.length === 0 && (await pages.getTotalCount()) > 0) {
      throw new Error('у токена стримера нет права moderator:read:followers');
    }
    return followers.map((item) => ({
      userId: item.userId,
      username: item.userDisplayName || item.userName,
      followedAt: item.followDate.toISOString(),
    }));
  });

// Все фолловеры канала для админки, с датой подписки. Список держится 5 минут, чтобы каждое открытие
// раздела не листало Twitch заново. null — нет токена стримера
export const createFollowerList = (api: ApiClient, ensureBroadcaster: () => Promise<boolean>) => {
  let cached: { until: number; list: Promise<BotFollowers['followers']> } | undefined;

  const load = async (): Promise<BotFollowers['followers']> => {
    const list = await fetchAllFollowers(api);
    return list.map(({ userId, followedAt }) => ({ userId, followedAt }));
  };

  return async (): Promise<BotFollowers['followers'] | null> => {
    if (!(await ensureBroadcaster())) return null;
    if (!cached || cached.until <= Date.now()) {
      const list = load();
      cached = { until: Date.now() + LIST_TTL, list };
      // Неудача не кэшируется
      list.catch(() => {
        if (cached?.list === list) cached = undefined;
      });
    }
    return cached.list;
  };
};

// Сверяет полученный от Twitch список с таблицей ChannelFollower и обновляет дневной снимок FollowerSnapshot.
// При подозрительном ответе (пустой список или массовый обвал) базу не трогает.
export const syncFollowersToDb = async (incoming: readonly TwitchFollowerRecord[], now = new Date()) => {
  const [stored, state] = await Promise.all([
    prisma.channelFollower.findMany(),
    prisma.systemState.findUnique({ where: { id: 1 }, select: { followersSyncedAt: true } }),
  ]);

  const diff = diffFollowers(stored, incoming);
  if (diff.suspicious) {
    console.warn(`[follow-sync] подозрительный ответ Twitch (${diff.suspicious}), база не изменена`);
    return { skipped: true as const, reason: diff.suspicious };
  }

  const isBaseline = state?.followersSyncedAt == null;
  const day = toUtcDay(now.getTime());
  const total = incoming.length;
  const gainedDelta = isBaseline ? 0 : diff.toCreate.length + diff.toRefollow.length;
  const lostDelta = isBaseline ? 0 : diff.toUnfollow.length;

  await prisma.$transaction(async (tx) => {
    if (diff.toCreate.length > 0) {
      await tx.channelFollower.createMany({ data: diff.toCreate });
    }
    for (const item of diff.toUpdate) {
      await tx.channelFollower.update({
        where: { twitchId: item.twitchId },
        data: { username: item.username, followedAt: item.followedAt },
      });
    }
    for (const item of diff.toRefollow) {
      await tx.channelFollower.update({
        where: { twitchId: item.twitchId },
        data: { username: item.username, followedAt: item.followedAt, unfollowedAt: null },
      });
    }
    if (diff.toUnfollow.length > 0) {
      await tx.channelFollower.updateMany({
        where: { twitchId: { in: diff.toUnfollow } },
        data: { unfollowedAt: now },
      });
    }
    await tx.followerSnapshot.upsert({
      where: { day },
      create: { day, total, gained: gainedDelta, lost: lostDelta },
      update: {
        total,
        ...(gainedDelta > 0 ? { gained: { increment: gainedDelta } } : {}),
        ...(lostDelta > 0 ? { lost: { increment: lostDelta } } : {}),
      },
    });
    await tx.systemState.upsert({
      where: { id: 1 },
      create: { id: 1, followersSyncedAt: now },
      update: { followersSyncedAt: now },
    });
  });

  console.log(
    `[follow-sync] всего: ${total}, новых: ${diff.toCreate.length}, вернулись: ${diff.toRefollow.length}, ` +
      `отписались: ${diff.toUnfollow.length}${isBaseline ? ' (первый снимок)' : ''}`,
  );
  return { skipped: false as const, total, gained: gainedDelta, lost: lostDelta };
};

// Мгновенная фиксация подписки из EventSub: чтобы не потерять тех, кто отпишется до следующей 30-минутной сверки.
export const recordFollowEvent = async (twitchId: string, username: string, followedAt = new Date()): Promise<void> => {
  try {
    const [existing, state] = await Promise.all([
      prisma.channelFollower.findUnique({ where: { twitchId } }),
      prisma.systemState.findUnique({ where: { id: 1 }, select: { followersSyncedAt: true } }),
    ]);
    const wasActive = existing !== null && existing.unfollowedAt === null;

    await prisma.$transaction(async (tx) => {
      await tx.channelFollower.upsert({
        where: { twitchId },
        create: { twitchId, username, followedAt, unfollowedAt: null },
        update: { username, followedAt, unfollowedAt: null },
      });
      // Обновляем дневной снимок только если уже был первый базовый снимок и зритель не был активным фолловером
      if (!wasActive && state?.followersSyncedAt != null) {
        const day = toUtcDay(followedAt.getTime());
        const total = await tx.channelFollower.count({ where: { unfollowedAt: null } });
        await tx.followerSnapshot.upsert({
          where: { day },
          create: { day, total, gained: 1, lost: 0 },
          update: { total, gained: { increment: 1 } },
        });
      }
    });
  } catch (error) {
    console.error(`[follow-sync] не удалось записать follow для ${username}:`, error);
  }
};

// Периодическая сверка фолловеров (раз в 30 минут + при старте бота) + ручной запуск из админки.
export const startFollowerSync = (api: ApiClient, ensureBroadcaster: () => Promise<boolean>) => {
  let running = false;

  const syncNow = async () => {
    if (running) throw new Error('сверка фолловеров уже идёт');
    running = true;
    try {
      if (!(await ensureBroadcaster())) return null;
      const incoming = await fetchAllFollowers(api);
      return await syncFollowersToDb(incoming);
    } finally {
      running = false;
    }
  };

  const runBackground = async () => {
    if (running) return;
    try {
      await syncNow();
    } catch (error) {
      console.error('[follow-sync] не удалось сверить фолловеров:', error);
    }
  };

  void runBackground();
  const timer = setInterval(() => void runBackground(), SYNC_INTERVAL_MS);
  timer.unref();
  return { stop: () => clearInterval(timer), syncNow };
};

// Один канал: ключ кэша — twitchId зрителя (карта живёт в процессе и денег не хранит).
export const createFollowerChecker = (api: ApiClient, ensureBroadcaster: () => Promise<boolean>) => {
  const cache = new Map<string, Entry>();
  let warnedNoToken = false;

  return async (twitchId: string): Promise<boolean> => {
    const hit = cache.get(twitchId);
    if (hit && hit.until > Date.now()) return hit.follower;

    if (!(await ensureBroadcaster())) {
      if (!warnedNoToken) {
        console.warn('[follow] нет токена стримера: бонус фолловера отключён. Откройте /auth/twitch/broadcaster/login');
        warnedNoToken = true;
      }
      return false; // не кэшируем: токен может появиться
    }

    try {
      // Нужен moderator:read:followers на токене стримера
      const res = await api.asUser(config.streamerId, (ctx) =>
        ctx.channels.getChannelFollowers(config.streamerId, twitchId),
      );
      const follower = res.data.length > 0;
      cache.set(twitchId, {
        follower,
        until: Date.now() + (follower ? FOLLOWER_TTL : NON_FOLLOWER_TTL),
      });
      return follower;
    } catch (error) {
      console.error(`[follow] не удалось проверить фолловера ${twitchId}:`, error);
      cache.set(twitchId, { follower: false, until: Date.now() + 60_000 });
      return false;
    }
  };
};
