// Общая логика для отслеживания фолловеров, отписок и графика динамики в админке.
// Чистые функции без обращения к базе и Twitch: используются ботом, сервером и клиентом.

const DAY_MS = 86_400_000;

export type TwitchFollowerRecord = {
  userId: string;
  username: string;
  followedAt: string;
};

export type StoredFollowerRecord = {
  twitchId: string;
  username: string;
  followedAt: Date;
  unfollowedAt: Date | null;
};

export type FollowerSuspiciousReason = 'empty-response' | 'massive-drop';

export type FollowerDiff = {
  toCreate: { twitchId: string; username: string; followedAt: Date }[];
  toUpdate: { twitchId: string; username: string; followedAt: Date }[];
  toRefollow: { twitchId: string; username: string; followedAt: Date }[];
  toUnfollow: string[];
  suspicious: FollowerSuspiciousReason | null;
};

// Минимум активных фолловеров в базе, начиная с которого проверяем защиту от массового «исчезновения» (>50%)
const MASSIVE_DROP_MIN_ACTIVE = 20;
const MASSIVE_DROP_RATIO = 0.5;

// Сверка списка фолловеров от Twitch с тем, что лежит в базе.
// При подозрительном ответе (пустой список при непустой базе или обвал >50% за раз) изменения не предлагаются.
export const diffFollowers = (
  stored: readonly StoredFollowerRecord[],
  incoming: readonly TwitchFollowerRecord[],
): FollowerDiff => {
  const empty: FollowerDiff = { toCreate: [], toUpdate: [], toRefollow: [], toUnfollow: [], suspicious: null };
  const activeCount = stored.reduce((count, row) => count + (row.unfollowedAt === null ? 1 : 0), 0);

  if (activeCount > 0 && incoming.length === 0) {
    return { ...empty, suspicious: 'empty-response' };
  }

  const storedMap = new Map<string, StoredFollowerRecord>();
  for (const row of stored) storedMap.set(row.twitchId, row);

  const incomingIds = new Set<string>();
  const toCreate: FollowerDiff['toCreate'] = [];
  const toUpdate: FollowerDiff['toUpdate'] = [];
  const toRefollow: FollowerDiff['toRefollow'] = [];

  for (const item of incoming) {
    incomingIds.add(item.userId);
    const followedAt = new Date(item.followedAt);
    const existing = storedMap.get(item.userId);
    if (!existing) {
      toCreate.push({ twitchId: item.userId, username: item.username, followedAt });
    } else if (existing.unfollowedAt !== null) {
      toRefollow.push({ twitchId: item.userId, username: item.username, followedAt });
    } else if (existing.username !== item.username || existing.followedAt.getTime() !== followedAt.getTime()) {
      toUpdate.push({ twitchId: item.userId, username: item.username, followedAt });
    }
  }

  const toUnfollow: string[] = [];
  for (const row of stored) {
    if (row.unfollowedAt === null && !incomingIds.has(row.twitchId)) {
      toUnfollow.push(row.twitchId);
    }
  }

  if (activeCount >= MASSIVE_DROP_MIN_ACTIVE && toUnfollow.length / activeCount > MASSIVE_DROP_RATIO) {
    return { ...empty, suspicious: 'massive-drop' };
  }

  return { toCreate, toUpdate, toRefollow, toUnfollow, suspicious: null };
};

export const FOLLOWER_PERIODS = [
  { id: '7', label: '7 дней', days: 7 },
  { id: '30', label: '30 дней', days: 30 },
  { id: 'all', label: 'Всё время', days: null },
] as const;

export type FollowerPeriod = (typeof FOLLOWER_PERIODS)[number]['id'];

export const parseFollowerPeriod = (value: unknown): FollowerPeriod =>
  value === '7' || value === 'all' ? value : '30';

export type AdminUnfollowedViewer = {
  username: string;
  // id в таблице Viewer для ссылки на профиль; null — зритель никогда не писал в чат
  viewerId: number | null;
  followedAt: string;
  unfollowedAt: string;
};

export type AdminUnfollowedResponse = {
  items: AdminUnfollowedViewer[];
  lastSyncedAt: string | null;
  activeFollowersCount: number;
};

export type FollowerSnapshotRow = {
  day: string; // YYYY-MM-DD (UTC)
  total: number;
  gained: number;
  lost: number;
};

export type FollowerChartBucket = {
  startDay: string;
  endDay: string;
  total: number;
  gained: number;
  lost: number;
};

export type FollowerSeries = {
  period: FollowerPeriod;
  firstSnapshotDay: string | null;
  startTotal: number;
  endTotal: number;
  gained: number;
  lost: number;
  bucketDays: number;
  buckets: FollowerChartBucket[];
};

export type AdminFollowerStats = FollowerSeries & {
  activeFollowersCount: number;
  lastSyncedAt: string | null;
};

export type FollowerEventPerson = {
  username: string;
  viewerId: number | null;
  followedAt: string;
  unfollowedAt: string | null;
};

export type AdminFollowerEvents = {
  from: string;
  to: string;
  followed: FollowerEventPerson[];
  unfollowed: FollowerEventPerson[];
};

const UTC_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

// Проверка параметра даты YYYY-MM-DD (UTC) для запроса событий за отрезок графика
export const parseUtcDay = (value: unknown): string | null => {
  if (typeof value !== 'string' || !UTC_DAY_RE.test(value)) return null;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) return null;
  return toUtcDay(ms) === value ? value : null;
};

const pluralYears = (years: number): string => {
  const mod100 = years % 100;
  const mod10 = years % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'лет';
  if (mod10 === 1) return 'год';
  if (mod10 >= 2 && mod10 <= 4) return 'года';
  return 'лет';
};

// Сколько времени зритель был подписан на канал: «< 1 дня», «14 дн.», «3 мес. 5 дн.», «1 год 2 мес.»
export const formatFollowDuration = (followedAtIso: string, unfollowedAtIso: string): string => {
  const diffMs = new Date(unfollowedAtIso).getTime() - new Date(followedAtIso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < DAY_MS) return '< 1 дня';
  const totalDays = Math.floor(diffMs / DAY_MS);
  if (totalDays < 30) return `${totalDays} дн.`;
  if (totalDays < 365) {
    const months = Math.floor(totalDays / 30);
    const days = totalDays % 30;
    return days > 0 ? `${months} мес. ${days} дн.` : `${months} мес.`;
  }
  const years = Math.floor(totalDays / 365);
  const months = Math.floor((totalDays % 365) / 30);
  const word = pluralYears(years);
  return months > 0 ? `${years} ${word} ${months} мес.` : `${years} ${word}`;
};

export const toUtcDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

const dayToMs = (day: string): number => Date.parse(`${day}T00:00:00.000Z`);

const BUCKET_DAY_STEPS = [1, 2, 7, 14, 30] as const;

const pickBucketDays = (totalDays: number, maxBuckets = 36): number =>
  BUCKET_DAY_STEPS.find((step) => Math.ceil(totalDays / step) <= maxBuckets) ?? BUCKET_DAY_STEPS[BUCKET_DAY_STEPS.length - 1]!;

// Строит ряд для графика «было → стало» за период:
// - до первого снимка (firstSnapshotDay) опирается на followedAt из базы (рост нынешних фолловеров);
// - начиная с firstSnapshotDay берёт точные дневные снимки (total, gained, lost).
export const buildFollowerSeries = (
  followers: readonly { followedAt: string; unfollowedAt: string | null }[],
  snapshots: readonly FollowerSnapshotRow[],
  period: FollowerPeriod,
  nowMs: number,
): FollowerSeries => {
  const sortedSnapshots = [...snapshots].sort((a, b) => a.day.localeCompare(b.day));
  const firstSnapshotDay = sortedSnapshots[0]?.day ?? null;

  if (followers.length === 0 && sortedSnapshots.length === 0) {
    return {
      period,
      firstSnapshotDay: null,
      startTotal: 0,
      endTotal: 0,
      gained: 0,
      lost: 0,
      bucketDays: 1,
      buckets: [],
    };
  }

  const today = toUtcDay(nowMs);
  const todayMs = dayToMs(today);

  let earliestDay = firstSnapshotDay ?? today;
  for (const follower of followers) {
    const day = follower.followedAt.slice(0, 10);
    if (day < earliestDay) earliestDay = day;
  }
  if (earliestDay > today) earliestDay = today;

  const rangeStartDay =
    period === '7'
      ? toUtcDay(todayMs - 6 * DAY_MS)
      : period === '30'
        ? toUtcDay(todayMs - 29 * DAY_MS)
        : earliestDay;

  const snapshotMap = new Map<string, FollowerSnapshotRow>();
  for (const snap of sortedSnapshots) snapshotMap.set(snap.day, snap);

  // Приход до первого снимка считаем по followedAt
  const preGainedByDay = new Map<string, number>();
  for (const follower of followers) {
    const followDay = follower.followedAt.slice(0, 10);
    if (firstSnapshotDay === null || followDay < firstSnapshotDay) {
      preGainedByDay.set(followDay, (preGainedByDay.get(followDay) ?? 0) + 1);
    }
  }

  // Сколько фолловеров было к началу выбранного периода (до rangeStartDay)
  let runningTotal = 0;
  let lastSnapBefore: FollowerSnapshotRow | null = null;
  for (const snap of sortedSnapshots) {
    if (snap.day < rangeStartDay) lastSnapBefore = snap;
    else break;
  }
  if (lastSnapBefore) {
    runningTotal = lastSnapBefore.total;
  } else {
    for (const follower of followers) {
      const followDay = follower.followedAt.slice(0, 10);
      const unfollowDay = follower.unfollowedAt ? follower.unfollowedAt.slice(0, 10) : null;
      if (followDay < rangeStartDay && (unfollowDay === null || unfollowDay >= rangeStartDay)) {
        runningTotal += 1;
      }
    }
  }
  const startTotal = runningTotal;

  const daily: { day: string; total: number; gained: number; lost: number }[] = [];
  for (let ms = dayToMs(rangeStartDay); ms <= todayMs; ms += DAY_MS) {
    const day = toUtcDay(ms);
    if (firstSnapshotDay !== null && day >= firstSnapshotDay) {
      const snap = snapshotMap.get(day);
      if (snap) {
        runningTotal = snap.total;
        daily.push({ day, total: snap.total, gained: snap.gained, lost: snap.lost });
      } else {
        daily.push({ day, total: runningTotal, gained: 0, lost: 0 });
      }
    } else {
      const gained = preGainedByDay.get(day) ?? 0;
      runningTotal += gained;
      daily.push({ day, total: runningTotal, gained, lost: 0 });
    }
  }

  const bucketDays = pickBucketDays(daily.length);
  const buckets: FollowerChartBucket[] = [];
  for (let i = 0; i < daily.length; i += bucketDays) {
    const slice = daily.slice(i, i + bucketDays);
    const first = slice[0]!;
    const last = slice[slice.length - 1]!;
    let gained = 0;
    let lost = 0;
    for (const point of slice) {
      gained += point.gained;
      lost += point.lost;
    }
    buckets.push({
      startDay: first.day,
      endDay: last.day,
      total: last.total,
      gained,
      lost,
    });
  }

  const gained = buckets.reduce((sum, b) => sum + b.gained, 0);
  const lost = buckets.reduce((sum, b) => sum + b.lost, 0);
  const endTotal = daily.at(-1)?.total ?? startTotal;

  return {
    period,
    firstSnapshotDay,
    startTotal,
    endTotal,
    gained,
    lost,
    bucketDays,
    buckets,
  };
};

// Цель фолловеров из Twitch Creator Goals: используется ботом, сокетом и виджетом оверлея.
export const FOLLOW_GOAL_DESCRIPTION_MAX = 120;

export type FollowGoalState = {
  id: string;
  description: string;
  currentAmount: number;
  targetAmount: number;
  achieved: boolean;
};

export type TwitchGoalLike = {
  id: string;
  type: string;
  description: string;
  currentAmount: number;
  targetAmount: number;
};

export const toFollowGoalState = (goal: TwitchGoalLike): FollowGoalState | null => {
  if (goal.type !== 'follower' || !Number.isFinite(goal.targetAmount) || goal.targetAmount <= 0) {
    return null;
  }
  const currentAmount = Math.max(0, Math.floor(goal.currentAmount));
  const targetAmount = Math.floor(goal.targetAmount);
  return {
    id: goal.id,
    description: goal.description.trim().slice(0, FOLLOW_GOAL_DESCRIPTION_MAX),
    currentAmount,
    targetAmount,
    achieved: currentAmount >= targetAmount,
  };
};

export const pickFollowGoal = (goals: readonly TwitchGoalLike[]): FollowGoalState | null => {
  for (const goal of goals) {
    const picked = toFollowGoalState(goal);
    if (picked) return picked;
  }
  return null;
};

export const computeFollowGoalPercent = (
  goal: Pick<FollowGoalState, 'currentAmount' | 'targetAmount'>,
): number => {
  if (goal.targetAmount <= 0) return 0;
  return Math.min(100, Math.max(0, Math.floor((goal.currentAmount / goal.targetAmount) * 100)));
};
