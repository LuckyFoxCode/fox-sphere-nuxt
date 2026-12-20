import type { startEventSub } from '../twitch/eventsub';
import type { createAnnouncer } from '../twitch/announcements';
import { recordFollowEvent, type createFollowerChecker } from '../twitch/followers';
import { coinExchangeOf, specialRewardOf } from '../twitch/rewards';
import { buildProfilePayload } from '../commands/profile';
import { config } from '../core/config';
import { prisma } from '../core/db';
import { messages } from '../core/language';
import { emitEvent } from '../core/socket';
import { RAID_BOSS_CONFIG } from '../../../shared/raidBoss';
import { startRaidBoss } from '../games/raidBoss';
import { getRaidBossSettings } from '../games/raidBossSettings';
import type { RaidBossReward } from '../twitch/raidBossReward';
import type { MusicReward } from '../twitch/musicReward';
import { getMusicSettings, submitMusicRequest } from '../stream/music';
import { exchangePointsForCoins } from '../economy/exchange';
import { buildLeaderboard, rankOf } from '../economy/leaderboard';
import { ensureViewer } from '../economy/viewers';
import { COIN_EXCHANGE_PACKAGES, type SpecialReward } from '../../../shared/economy';
import type { RewardRedeemPayload } from '../../../shared/events';
import type { LiveBase } from './types';

type AlertHandlersDeps = LiveBase & {
  isFollower: ReturnType<typeof createFollowerChecker>;
  announcer: ReturnType<typeof createAnnouncer>;
  lastColor: Map<string, string>;
  raidBossReward: Pick<RaidBossReward, 'settle'>;
  musicReward: Pick<MusicReward, 'settle'>;
};

type EventSubHandlers = Pick<
  Parameters<typeof startEventSub>[0],
  'onFollow' | 'onRaid' | 'onRewardRedeem' | 'onBits' | 'onSub'
>;

// Алерты EventSub: в оверлей событие уходит всегда, а в чат отвечает только prod
export const createAlertHandlers = ({
  chat,
  channel,
  showBotMessage,
  isFollower,
  announcer,
  lastColor,
  raidBossReward,
  musicReward,
}: AlertHandlersDeps): EventSubHandlers => {
  // Награда «Raid Boss»: баллы списаны, и теперь либо бой состоится (активация подтверждается), либо баллы вернутся
  const summonRaidBoss = async (reward: RewardRedeemPayload, rewardId: string) => {
    const settle = (status: 'FULFILLED' | 'CANCELED') => async () => {
      try {
        await raidBossReward.settle(rewardId, reward.redemptionId, status);
      } catch (error) {
        console.error(`[raid-boss] активацию ${reward.redemptionId} не удалось закрыть (${status}):`, error);
      }
    };
    const viewer = await ensureViewer(reward.userId, reward.username, {
      isMod: false,
      isSubscriber: false,
      isBroadcaster: false,
      isVip: false,
      isFollower: false,
    });
    const result = startRaidBoss({
      source: { kind: 'points', by: reward.username },
      summoner: { viewerId: viewer.id, twitchId: reward.userId, username: reward.username },
      onCancelled: settle('CANCELED'),
      onFought: settle('FULFILLED'),
    });
    if (result.status === 'busy') await settle('CANCELED')();
  };

  // «Check My Stats» и «Flex Leaderboard»: те же данные, что у !profile, но по награде, а не по команде
  const showSpecialReward = async (kind: SpecialReward, reward: RewardRedeemPayload) => {
    const existing = await prisma.viewer.findUnique({ where: { twitchId: reward.userId } });
    const viewer =
      existing ??
      (await ensureViewer(reward.userId, reward.username, {
        isMod: false,
        isSubscriber: false,
        isBroadcaster: false,
        isVip: false,
        isFollower: false,
      }));
    const isBroadcaster = reward.userId === config.streamerId;
    const roles = {
      isBroadcaster,
      isMod: viewer.isMod,
      isSubscriber: viewer.isSubscriber,
      isVip: false,
      isFollower: isBroadcaster || viewer.isSubscriber ? false : await isFollower(reward.userId),
    };
    if (kind === 'stats') {
      const color = lastColor.get(reward.userId) ?? '#9146FF';
      const profile = await buildProfilePayload(viewer, { displayName: reward.username, color, roles });
      emitEvent('profile:show', profile);
      // В dev только оверлей: в чат пишет боевой бот. Текст нужен тому, кто не успел прочесть карточку
      if (!config.isProduction) return;
      const text = messages().profile(reward.username, {
        lvl: profile.lvl,
        xp: profile.xp - profile.startXp,
        xpToNext: profile.maxXp - profile.startXp,
        coins: profile.coins,
        rank: await rankOf(viewer),
      });
      await chat.say(channel, text);
      await showBotMessage(text);
      return;
    }
    const board = await buildLeaderboard(viewer, reward.username);
    emitEvent('leaderboard:show', board);
    // В dev только оверлей: в чат пишет боевой бот
    if (!config.isProduction || board.entries.length === 0) return;
    const text = messages().leaderboard(
      reward.username,
      board.entries.map((entry) => `${entry.rank}. ${entry.username} (lvl ${entry.lvl})`).join(' · '),
      board.you ? `${board.you.rank}` : null,
    );
    await chat.say(channel, text);
    await showBotMessage(text);
  };

  return {
    onFollow: async (follow) => {
      console.log(`[follow] ${follow.username}`);
      emitEvent('twitch:follow', follow);
      void recordFollowEvent(follow.userId, follow.username);
      // В dev только лог: на тот же follow уже отвечает боевой бот
      if (!config.isProduction) {
        console.log('[follow] dev: благодарность в чат не отправляется');
        return;
      }
      const text = messages().follow(follow.username);
      await chat.say(channel, text);
      await showBotMessage(text);
    },
    onRaid: async (raid) => {
      console.log(`[raid] ${raid.raiderName}, зрителей: ${raid.viewers}`);
      emitEvent('twitch:raid', raid);
      // В dev только лог: на тот же рейд уже отвечает боевой бот
      if (!config.isProduction) {
        console.log('[raid] dev: анонс и шаутаут не отправляются');
        return;
      }
      await announcer.announce(messages().raid(raid.raiderName, raid.viewers), 'purple');
      await announcer.shoutout(raid.raiderId);
      // Босс за рейд: пока выключен по умолчанию (RAID_BOSS_AUTO=true), и только на боевом канале
      if ((await getRaidBossSettings()).auto && raid.viewers >= RAID_BOSS_CONFIG.MIN_RAID_VIEWERS) {
        startRaidBoss({ source: { kind: 'raid', by: raid.raiderName } });
      }
    },
    onRewardRedeem: async (reward) => {
      console.log(`[reward] ${reward.username}: ${reward.rewardTitle}`);
      const { rewardId } = await getRaidBossSettings();
      if (rewardId && reward.rewardId === rewardId) {
        await summonRaidBoss(reward, rewardId);
        return;
      }
      // Награда «Song Request»: проверяем трек и отправляем на премодерацию; при отказе возвращаем баллы
      const music = await getMusicSettings();
      if (music.rewardId && reward.rewardId === music.rewardId) {
        const result = await submitMusicRequest({
          input: reward.userInput ?? '',
          username: reward.username,
          userId: reward.userId,
          redemptionId: reward.redemptionId,
          rewardId: music.rewardId,
          bypassModeration: false,
        });
        if (!result.ok) {
          await musicReward.settle(music.rewardId, reward.redemptionId, 'CANCELED').catch((error: unknown) => {
            console.error(`[music] не удалось вернуть баллы ${reward.redemptionId}:`, error);
          });
          if (config.isProduction) {
            const text = `@${reward.username}, заказ отклонён (${result.message}) — баллы возвращены.`;
            await chat.say(channel, text);
            await showBotMessage(text);
          }
          return;
        }
        if (config.isProduction) {
          const text = `@${reward.username} отправил трек на проверку: ${result.item.title}`;
          await chat.say(channel, text);
          await showBotMessage(text);
        }
        return;
      }
      // Особая награда заменяет общий алерт и общий ответ своей карточкой на оверлее
      const special = specialRewardOf(reward);
      if (special) {
        await showSpecialReward(special, reward);
        return;
      }
      // Обмен баллов на монеты: общий алерт остаётся, а ответ в чат свой (с суммой)
      const exchange = coinExchangeOf(reward);
      if (exchange) {
        // Баллы уже списаны Twitch, поэтому зрителя без записи создаём, а не пропускаем
        const viewer = await ensureViewer(reward.userId, reward.username, {
          isMod: false,
          isSubscriber: false,
          isBroadcaster: false,
          isVip: false,
          isFollower: false,
        });
        const result = await exchangePointsForCoins(viewer, exchange, reward.redemptionId);
        if (result.status === 'duplicate') {
          console.log(`[reward] повтор активации ${reward.redemptionId}, монеты не начислены`);
          return;
        }
        emitEvent('twitch:reward-redeem', reward);
        console.log(`[reward] обмен: +${result.coins} монет для ${reward.username}`);
        if (!config.isProduction) {
          console.log('[reward] dev: ответ в чат не отправляется');
          return;
        }
        const text = messages().exchange(reward.username, COIN_EXCHANGE_PACKAGES[exchange].title, result.coins);
        await chat.say(channel, text);
        await showBotMessage(text);
        return;
      }
      emitEvent('twitch:reward-redeem', reward);
      // В dev только лог: на ту же награду уже отвечает боевой бот
      if (!config.isProduction) {
        console.log('[reward] dev: ответ в чат не отправляется');
        return;
      }
      const text = messages().reward(reward.username, reward.rewardTitle);
      await chat.say(channel, text);
      await showBotMessage(text);
    },
    onBits: (cheer) => {
      console.log(`[bits] ${cheer.username ?? 'аноним'}: ${cheer.bits}`);
      emitEvent('twitch:bits', cheer);
    },
    onSub: (sub) => {
      console.log(`[sub] ${sub.kind}: ${sub.username ?? 'аноним'}`);
      emitEvent('twitch:sub', sub);
    },
  };
};
