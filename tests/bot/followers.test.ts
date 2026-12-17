import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../bot/src/core/db';
import { recordFollowEvent, syncFollowersToDb } from '../../bot/src/twitch/followers';
import { resetDb } from './helpers';

describe('follower sync in bot DB', () => {
  beforeEach(resetDb);

  it('records baseline snapshot with 0 gained/lost, then tracks unfollow, refollow and EventSub follow', async () => {
    const day1 = new Date('2026-03-01T12:00:00.000Z');
    const baseline = await syncFollowersToDb(
      [
        { userId: '1', username: 'Alice', followedAt: '2026-01-10T10:00:00.000Z' },
        { userId: '2', username: 'Bob', followedAt: '2026-02-01T10:00:00.000Z' },
      ],
      day1,
    );
    expect(baseline).toEqual({ skipped: false, total: 2, gained: 0, lost: 0 });

    const snap1 = await prisma.followerSnapshot.findUniqueOrThrow({ where: { day: '2026-03-01' } });
    expect(snap1).toMatchObject({ total: 2, gained: 0, lost: 0 });

    // EventSub follow on same day -> increments gained & total without double-counting on next sync
    await recordFollowEvent('3', 'Charlie', new Date('2026-03-01T13:00:00.000Z'));
    const snapAfterFollow = await prisma.followerSnapshot.findUniqueOrThrow({ where: { day: '2026-03-01' } });
    expect(snapAfterFollow).toMatchObject({ total: 3, gained: 1, lost: 0 });

    // Next sync: Bob unfollowed, Alice renamed, Charlie already present
    const day2 = new Date('2026-03-02T12:00:00.000Z');
    const sync2 = await syncFollowersToDb(
      [
        { userId: '1', username: 'AliceRenamed', followedAt: '2026-01-10T10:00:00.000Z' },
        { userId: '3', username: 'Charlie', followedAt: '2026-03-01T13:00:00.000Z' },
      ],
      day2,
    );
    expect(sync2).toEqual({ skipped: false, total: 2, gained: 0, lost: 1 });

    const bob = await prisma.channelFollower.findUniqueOrThrow({ where: { twitchId: '2' } });
    expect(bob.unfollowedAt?.toISOString()).toBe(day2.toISOString());

    const alice = await prisma.channelFollower.findUniqueOrThrow({ where: { twitchId: '1' } });
    expect(alice.username).toBe('AliceRenamed');

    // Suspicious empty response -> skipped, DB untouched
    const skipped = await syncFollowersToDb([], new Date('2026-03-02T13:00:00.000Z'));
    expect(skipped).toEqual({ skipped: true, reason: 'empty-response' });

    // Bob returns -> unfollowedAt cleared, gained +1
    const day3 = new Date('2026-03-03T12:00:00.000Z');
    const sync3 = await syncFollowersToDb(
      [
        { userId: '1', username: 'AliceRenamed', followedAt: '2026-01-10T10:00:00.000Z' },
        { userId: '2', username: 'Bob', followedAt: '2026-03-03T11:00:00.000Z' },
        { userId: '3', username: 'Charlie', followedAt: '2026-03-01T13:00:00.000Z' },
      ],
      day3,
    );
    expect(sync3).toEqual({ skipped: false, total: 3, gained: 1, lost: 0 });
    const bobBack = await prisma.channelFollower.findUniqueOrThrow({ where: { twitchId: '2' } });
    expect(bobBack.unfollowedAt).toBeNull();
  });
});
