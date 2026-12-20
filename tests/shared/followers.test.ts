import { describe, expect, it } from 'vitest';
import {
  FOLLOW_GOAL_DESCRIPTION_MAX,
  buildFollowerSeries,
  computeFollowGoalPercent,
  diffFollowers,
  formatFollowDuration,
  parseFollowerPeriod,
  parseUtcDay,
  pickFollowGoal,
  toFollowGoalState,
  toUtcDay,
  type StoredFollowerRecord,
  type TwitchFollowerRecord,
} from '../../shared/followers';

describe('diffFollowers', () => {
  const stored = (id: string, username: string, followedAt: string, unfollowedAt: string | null = null): StoredFollowerRecord => ({
    twitchId: id,
    username,
    followedAt: new Date(followedAt),
    unfollowedAt: unfollowedAt ? new Date(unfollowedAt) : null,
  });

  const incoming = (id: string, username: string, followedAt: string): TwitchFollowerRecord => ({
    userId: id,
    username,
    followedAt,
  });

  it('classifies new, updated, refollowed and unfollowed records', () => {
    const db: StoredFollowerRecord[] = [
      stored('1', 'alice', '2026-01-01T10:00:00.000Z'), // unchanged
      stored('2', 'bob_old', '2026-01-02T10:00:00.000Z'), // renamed
      stored('3', 'charlie', '2026-01-03T10:00:00.000Z'), // unfollowed
      stored('4', 'dave', '2026-01-04T10:00:00.000Z', '2026-02-01T10:00:00.000Z'), // refollowed
      stored('5', 'eve', '2026-01-05T10:00:00.000Z', '2026-02-02T10:00:00.000Z'), // stays unfollowed
    ];
    const twitch: TwitchFollowerRecord[] = [
      incoming('1', 'alice', '2026-01-01T10:00:00.000Z'),
      incoming('2', 'bob_new', '2026-01-02T10:00:00.000Z'),
      incoming('4', 'dave', '2026-03-01T12:00:00.000Z'),
      incoming('6', 'frank', '2026-03-02T12:00:00.000Z'),
    ];

    const diff = diffFollowers(db, twitch);
    expect(diff.suspicious).toBeNull();
    expect(diff.toCreate.map((r) => r.twitchId)).toEqual(['6']);
    expect(diff.toUpdate.map((r) => ({ id: r.twitchId, name: r.username }))).toEqual([{ id: '2', name: 'bob_new' }]);
    expect(diff.toRefollow.map((r) => r.twitchId)).toEqual(['4']);
    expect(diff.toUnfollow).toEqual(['3']);
  });

  it('flags empty Twitch response when DB has active followers', () => {
    const db = [stored('1', 'alice', '2026-01-01T10:00:00.000Z')];
    const diff = diffFollowers(db, []);
    expect(diff.suspicious).toBe('empty-response');
    expect(diff.toUnfollow).toEqual([]);
  });

  it('allows empty Twitch response when DB has no active followers', () => {
    const db = [stored('1', 'alice', '2026-01-01T10:00:00.000Z', '2026-01-05T10:00:00.000Z')];
    const diff = diffFollowers(db, []);
    expect(diff.suspicious).toBeNull();
    expect(diff.toUnfollow).toEqual([]);
  });

  it('flags massive drop (>50%) when DB has at least 20 active followers', () => {
    const db = Array.from({ length: 20 }, (_, i) => stored(`${i + 1}`, `user${i + 1}`, '2026-01-01T10:00:00.000Z'));
    // Only 9 remain -> 11 unfollowed (55%)
    const twitch = Array.from({ length: 9 }, (_, i) => incoming(`${i + 1}`, `user${i + 1}`, '2026-01-01T10:00:00.000Z'));
    const diff = diffFollowers(db, twitch);
    expect(diff.suspicious).toBe('massive-drop');
    expect(diff.toUnfollow).toEqual([]);
  });

  it('allows normal drops when DB has >= 20 active followers (<=50%)', () => {
    const db = Array.from({ length: 20 }, (_, i) => stored(`${i + 1}`, `user${i + 1}`, '2026-01-01T10:00:00.000Z'));
    // 10 remain -> 10 unfollowed (50%, not > 50%)
    const twitch = Array.from({ length: 10 }, (_, i) => incoming(`${i + 1}`, `user${i + 1}`, '2026-01-01T10:00:00.000Z'));
    const diff = diffFollowers(db, twitch);
    expect(diff.suspicious).toBeNull();
    expect(diff.toUnfollow).toHaveLength(10);
  });
});

describe('parseFollowerPeriod', () => {
  it('parses valid periods and falls back to 30', () => {
    expect(parseFollowerPeriod('7')).toBe('7');
    expect(parseFollowerPeriod('30')).toBe('30');
    expect(parseFollowerPeriod('all')).toBe('all');
    expect(parseFollowerPeriod('invalid')).toBe('30');
    expect(parseFollowerPeriod(undefined)).toBe('30');
  });
});

describe('formatFollowDuration', () => {
  it('formats durations from under a day to multiple years', () => {
    expect(formatFollowDuration('2026-01-10T10:00:00.000Z', '2026-01-10T15:00:00.000Z')).toBe('< 1 дня');
    expect(formatFollowDuration('2026-01-10T10:00:00.000Z', '2026-01-09T10:00:00.000Z')).toBe('< 1 дня');
    expect(formatFollowDuration('2026-01-01T00:00:00.000Z', '2026-01-15T00:00:00.000Z')).toBe('14 дн.');
    expect(formatFollowDuration('2026-01-01T00:00:00.000Z', '2026-03-02T00:00:00.000Z')).toBe('2 мес.');
    expect(formatFollowDuration('2026-01-01T00:00:00.000Z', '2026-03-07T00:00:00.000Z')).toBe('2 мес. 5 дн.');
    expect(formatFollowDuration('2025-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe('1 год');
    expect(formatFollowDuration('2024-01-01T00:00:00.000Z', '2026-03-10T00:00:00.000Z')).toBe('2 года 2 мес.');
    expect(formatFollowDuration('2021-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe('5 лет');
    expect(formatFollowDuration('2015-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toBe('11 лет');
  });
});

describe('buildFollowerSeries', () => {
  const nowMs = Date.parse('2026-03-10T12:00:00.000Z');

  it('returns empty series when there is no data', () => {
    const res = buildFollowerSeries([], [], '30', nowMs);
    expect(res.buckets).toEqual([]);
    expect(res.startTotal).toBe(0);
    expect(res.endTotal).toBe(0);
    expect(res.firstSnapshotDay).toBeNull();
  });

  it('uses followedAt before firstSnapshotDay and snapshots from firstSnapshotDay onwards', () => {
    const followers = [
      { followedAt: '2026-03-01T10:00:00.000Z', unfollowedAt: null },
      { followedAt: '2026-03-05T10:00:00.000Z', unfollowedAt: null },
      { followedAt: '2026-03-06T10:00:00.000Z', unfollowedAt: '2026-03-09T10:00:00.000Z' },
      { followedAt: '2026-03-08T10:00:00.000Z', unfollowedAt: null },
    ];
    const snapshots = [
      { day: '2026-03-08', total: 4, gained: 1, lost: 0 },
      // 2026-03-09 missing snapshot -> should carry total=4 with 0/0? Wait: let's include 03-09 and omit 03-10 to test carry!
      { day: '2026-03-09', total: 3, gained: 0, lost: 1 },
    ];

    const res = buildFollowerSeries(followers, snapshots, '7', nowMs);
    expect(res.firstSnapshotDay).toBe('2026-03-08');
    // 7-day range: 2026-03-04 .. 2026-03-10
    expect(res.buckets).toHaveLength(7);
    expect(res.startTotal).toBe(1); // 2026-03-01 follower
    expect(res.endTotal).toBe(3); // carried from 2026-03-09 to 2026-03-10
    expect(res.gained).toBe(3); // 03-05 (+1), 03-06 (+1), 03-08 (+1)
    expect(res.lost).toBe(1); // 03-09 (-1)
    expect(res.buckets[0]).toEqual({ startDay: '2026-03-04', endDay: '2026-03-04', total: 1, gained: 0, lost: 0 });
    expect(res.buckets[1]).toEqual({ startDay: '2026-03-05', endDay: '2026-03-05', total: 2, gained: 1, lost: 0 });
    expect(res.buckets[6]).toEqual({ startDay: '2026-03-10', endDay: '2026-03-10', total: 3, gained: 0, lost: 0 });
  });

  it('uses previous snapshot for startTotal when snapshots exist before rangeStartDay', () => {
    const snapshots = [
      { day: '2026-02-20', total: 100, gained: 0, lost: 0 },
      { day: '2026-03-06', total: 105, gained: 6, lost: 1 },
    ];
    const res = buildFollowerSeries([], snapshots, '7', nowMs);
    expect(res.startTotal).toBe(100);
    expect(res.endTotal).toBe(105);
    expect(res.gained).toBe(6);
    expect(res.lost).toBe(1);
  });

  it('groups long ranges into multi-day buckets for period=all', () => {
    const followers = [
      { followedAt: '2025-01-01T10:00:00.000Z', unfollowedAt: null },
      { followedAt: '2026-03-10T10:00:00.000Z', unfollowedAt: null },
    ];
    const res = buildFollowerSeries(followers, [], 'all', nowMs);
    expect(res.bucketDays).toBeGreaterThan(1);
    expect(res.buckets.length).toBeLessThanOrEqual(36);
    expect(res.startTotal).toBe(0);
    expect(res.endTotal).toBe(2);
    expect(res.gained).toBe(2);
    expect(toUtcDay(nowMs)).toBe('2026-03-10');
  });
});

describe('parseUtcDay', () => {
  it('accepts valid YYYY-MM-DD dates and rejects invalid ones', () => {
    expect(parseUtcDay('2026-03-10')).toBe('2026-03-10');
    expect(parseUtcDay('2026-02-30')).toBeNull();
    expect(parseUtcDay('2026-3-1')).toBeNull();
    expect(parseUtcDay('not-a-date')).toBeNull();
    expect(parseUtcDay(123)).toBeNull();
  });
});

describe('follow goal helpers', () => {
  it('toFollowGoalState maps valid follower goal and ignores others', () => {
    expect(
      toFollowGoalState({
        id: 'g1',
        type: 'follower',
        description: '  Road to 1k  ',
        currentAmount: 420.9,
        targetAmount: 1000,
      }),
    ).toEqual({
      id: 'g1',
      description: 'Road to 1k',
      currentAmount: 420,
      targetAmount: 1000,
      achieved: false,
    });

    expect(
      toFollowGoalState({
        id: 'g2',
        type: 'follower',
        description: 'x'.repeat(FOLLOW_GOAL_DESCRIPTION_MAX + 20),
        currentAmount: 1200,
        targetAmount: 1000,
      }),
    ).toEqual({
      id: 'g2',
      description: 'x'.repeat(FOLLOW_GOAL_DESCRIPTION_MAX),
      currentAmount: 1200,
      targetAmount: 1000,
      achieved: true,
    });

    expect(
      toFollowGoalState({ id: 'g3', type: 'subscription', description: 'Subs', currentAmount: 5, targetAmount: 10 }),
    ).toBeNull();
    expect(
      toFollowGoalState({ id: 'g4', type: 'follower', description: 'Bad', currentAmount: 0, targetAmount: 0 }),
    ).toBeNull();
    expect(
      toFollowGoalState({ id: 'g5', type: 'follower', description: 'Bad', currentAmount: -3, targetAmount: 10 }),
    ).toEqual({
      id: 'g5',
      description: 'Bad',
      currentAmount: 0,
      targetAmount: 10,
      achieved: false,
    });
  });

  it('pickFollowGoal selects the first valid follower goal', () => {
    expect(pickFollowGoal([])).toBeNull();
    expect(
      pickFollowGoal([
        { id: 's1', type: 'subscription', description: 'Subs', currentAmount: 2, targetAmount: 5 },
        { id: 'f0', type: 'follower', description: 'Zero', currentAmount: 0, targetAmount: 0 },
        { id: 'f1', type: 'follower', description: 'Next goal', currentAmount: 50, targetAmount: 100 },
      ]),
    ).toEqual({
      id: 'f1',
      description: 'Next goal',
      currentAmount: 50,
      targetAmount: 100,
      achieved: false,
    });
  });

  it('computeFollowGoalPercent clamps values between 0 and 100', () => {
    expect(computeFollowGoalPercent({ currentAmount: 0, targetAmount: 0 })).toBe(0);
    expect(computeFollowGoalPercent({ currentAmount: -5, targetAmount: 100 })).toBe(0);
    expect(computeFollowGoalPercent({ currentAmount: 25, targetAmount: 100 })).toBe(25);
    expect(computeFollowGoalPercent({ currentAmount: 99, targetAmount: 100 })).toBe(99);
    expect(computeFollowGoalPercent({ currentAmount: 150, targetAmount: 100 })).toBe(100);
  });
});
