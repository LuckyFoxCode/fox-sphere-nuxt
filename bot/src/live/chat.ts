import type { ChatMessage, UserNotice } from '@twurple/chat';
import type { createRegistry } from '../commands';
import type { createBadgeResolver } from '../twitch/badges';
import type { createChatReactions } from '../twitch/reactions';
import type { createFollowerChecker } from '../twitch/followers';
import { config } from '../core/config';
import { logError } from '../core/errorLog';
import { emitEvent } from '../core/socket';
import { getActiveHero } from '../economy/heroes';
import { awardWatchStreak } from '../economy/watchStreak';
import { awardBonusXp, awardMessageXp, ensureViewer } from '../economy/viewers';
import type { ChatMessagePayload } from '../../../shared/events';
import { DEFAULT_HERO_ID } from '../../../shared/heroes';
import type { LiveBase } from './types';
import type { XpHelpers } from './xp';

type ChatHandlersDeps = LiveBase & {
  isFollower: ReturnType<typeof createFollowerChecker>;
  badges: ReturnType<typeof createBadgeResolver>;
  reactions: ReturnType<typeof createChatReactions>;
  registry: ReturnType<typeof createRegistry>;
  noXpIds: Set<string>;
  // Цвет ника из последнего сообщения зрителя: нужен карточкам по наградам (live/alerts.ts)
  lastColor: Map<string, string>;
  xp: XpHelpers;
};

// Сообщения чата и рубежи watch streak: команды, XP, наклейки и событие `chat:message` для оверлея
export const registerChatHandlers = ({
  chat,
  channel,
  showBotMessage,
  isFollower,
  badges,
  reactions,
  registry,
  noXpIds,
  lastColor,
  xp: { showXpAward, tryAddStreamXp, countLotteryTicket },
}: ChatHandlersDeps) => {
  // Общая часть payload `chat:message`; роли и бейджи дописываются по месту
  const baseChatPayload = (
    msg: ChatMessage | UserNotice,
    text: string,
    isAction = false,
  ): Pick<
    ChatMessagePayload,
    | 'id'
    | 'userId'
    | 'username'
    | 'displayName'
    | 'color'
    | 'text'
    | 'emotes'
    | 'timestamp'
    | 'isHighlight'
    | 'isAction'
  > => ({
    id: msg.id,
    userId: msg.userInfo.userId,
    username: msg.userInfo.userName,
    displayName: msg.userInfo.displayName,
    color: msg.userInfo.color || '#9146FF',
    text,
    emotes: Object.fromEntries(msg.emoteOffsets),
    timestamp: msg.date.getTime(),
    // У USERNOTICE (рубеж стрика) подсветки нет
    isHighlight: 'isHighlight' in msg ? msg.isHighlight : false,
    isAction,
  });

  // Общий обработчик обычных сообщений и `/me` (Twurple шлёт их разными событиями: onMessage и onAction)
  const handleChatMessage = async (text: string, msg: ChatMessage, isAction: boolean) => {
    const info = msg.userInfo;
    lastColor.set(info.userId, info.color || '#9146FF');
    console.log(isAction ? `[chat] * ${info.displayName} ${text}` : `[chat] ${info.displayName}: ${text}`);

    try {
      // Helix нужен только фолловеру; стримеру и сабам проверка не нужна (у них и так максимум)
      const needsFollowCheck = !info.isBroadcaster && !info.isSubscriber;
      const roles = {
        isMod: info.isMod,
        isSubscriber: info.isSubscriber,
        isBroadcaster: info.isBroadcaster,
        isVip: info.isVip,
        isFollower: needsFollowCheck ? await isFollower(info.userId) : false,
      };
      const viewer = await ensureViewer(info.userId, info.displayName, roles);

      const isBot = config.botId !== '' && info.userId === config.botId;
      const activeHero = await getActiveHero(viewer.id, {
        isBroadcaster: roles.isBroadcaster,
        isSubscriber: roles.isSubscriber,
        isMod: roles.isMod,
        isBot,
      }).catch((error: unknown) => {
        console.error(`[hero] герой ${info.displayName} не определён, беру ${DEFAULT_HERO_ID}:`, error);
        return { heroId: DEFAULT_HERO_ID, skin: DEFAULT_HERO_ID };
      });

      // В чат оверлея сообщение уходит до команд, чтобы ответ бота шёл следом, а не раньше
      const payload = {
        ...baseChatPayload(msg, text, isAction),
        badges: badges.urls(info.badges),
        userLvl: viewer.lvl,
        isMod: roles.isMod,
        isFollower: roles.isFollower,
        isFounder: viewer.isFounder,
        isSubscriber: roles.isSubscriber,
        isVip: roles.isVip,
        isPermanentVip: viewer.isPermanentVip || viewer.isLuckyVip,
        isBroadcaster: roles.isBroadcaster,
        isBot,
        // Сбой базы не должен убирать героя с экрана: при ошибке берём бесплатного, а ошибку пишем в лог
        hero: {
          heroId: activeHero.heroId,
          skin: activeHero.skin,
        },
      };
      emitEvent('chat:message', payload);
      void reactions
        .handleMessage({
          id: payload.id,
          userId: payload.userId,
          text: payload.text,
          emotes: payload.emotes,
          isBot,
          prefix: config.prefix,
        })
        .catch((error: unknown) => console.error('[reactions] ошибка обработки реакции:', error));
      const reply = async (answer: string) => {
        console.log(`[bot] ответ: ${answer}`);
        await chat.say(channel, answer, { replyTo: msg });
        await showBotMessage(answer);
      };

      if (!isAction) {
        const isCommand = await registry.dispatch(text, (args) => ({
          viewer,
          displayName: info.displayName,
          color: info.color || '#9146FF',
          roles,
          args,
          reply,
        }));
        if (isCommand) console.log(`[bot] команда от ${info.displayName} обработана`);
      }

      // msg.channelId — id канала из самого сообщения: стример отсеется и без TWITCH_USER_ID
      if (info.userId === msg.channelId || noXpIds.has(info.userId)) return;

      // Недельный XP лотереи считается отдельно от обычного: свой кулдаун, без ролей и буста
      await countLotteryTicket(info.displayName, info.userId, viewer);

      const result = await awardMessageXp(viewer, roles, activeHero.heroId);
      if (result.status === 'cooldown') {
        console.log(`[xp] ${info.displayName}: кулдаун, ещё ${Math.ceil(result.waitMs / 1000)} с`);
      } else {
        console.log(
          `[xp] ${info.displayName}: +${result.xp} XP${result.passiveBonus > 0 ? ' (+1 маг)' : ''} ` +
            `(${roles.isBroadcaster ? 'стример' : roles.isSubscriber ? 'саб' : roles.isFollower ? 'фолловер' : 'зритель'}${roles.isVip ? ', VIP' : ''}) ` +
            `(всего XP ${result.totalXp}, уровень ${result.lvl})`,
        );
        emitEvent('hero:xp-gain', {
          userId: info.userId,
          amount: result.xp,
          ...(result.passiveBonus > 0 ? { bonus: true } : {}),
        });
        // Тот же XP идёт стриму
        await showXpAward({ viewer, username: info.displayName }, result, reply, await tryAddStreamXp(result.xp));
      }
    } catch (error) {
      await logError('обработка сообщения чата', error);
    }
  };

  chat.onMessage((_channel, _user, text, msg) => handleChatMessage(text, msg, false));
  chat.onAction((_channel, _user, text, msg) => handleChatMessage(text, msg, true));

  // Рубеж watch streak: Twitch присылает его USERNOTICE-ом, когда зритель делится стриком в чате.
  // Плашка в чате показывается на любом значении, награда и алерт только на рубежах 3, 5, 7 и каждом 5-м с 10.
  chat.onViewerMilestone(async (_channel, user, milestone, msg) => {
    if (milestone.categoryName !== 'watch-streak' || !milestone.value) return;
    const info = msg.userInfo;
    const streak = milestone.value;
    console.log(`[streak] ${info.displayName}: ${streak} стримов подряд`);

    try {
      const needsFollowCheck = !info.isBroadcaster && !info.isSubscriber;
      const roles = {
        isMod: info.isMod,
        isSubscriber: info.isSubscriber,
        isBroadcaster: info.isBroadcaster,
        isVip: info.isVip,
        isFollower: needsFollowCheck ? await isFollower(info.userId) : false,
      };
      const viewer = await ensureViewer(info.userId, info.displayName, roles);

      const milestoneHero = await getActiveHero(viewer.id, {
        isBroadcaster: roles.isBroadcaster,
        isSubscriber: roles.isSubscriber,
        isMod: roles.isMod,
      }).catch((error: unknown) => {
        console.error(`[hero] герой ${info.displayName} не определён, беру ${DEFAULT_HERO_ID}:`, error);
        return { heroId: DEFAULT_HERO_ID, skin: DEFAULT_HERO_ID };
      });

      emitEvent('chat:message', {
        ...baseChatPayload(msg, milestone.message ?? ''),
        badges: badges.urls(info.badges),
        userLvl: viewer.lvl,
        isMod: roles.isMod,
        isFollower: roles.isFollower,
        isFounder: viewer.isFounder,
        isSubscriber: roles.isSubscriber,
        isVip: roles.isVip,
        isPermanentVip: viewer.isPermanentVip || viewer.isLuckyVip,
        isBroadcaster: roles.isBroadcaster,
        isBot: false,
        hero: {
          heroId: milestoneHero.heroId,
          skin: milestoneHero.skin,
        },
        // reward — баллы канала от Twitch за этот рубеж, к нашим монетам они не относятся
        watchStreak: { value: streak, reward: milestone.reward ?? 0 },
      });

      const award = await awardWatchStreak(viewer, streak);
      if (!award) return;
      console.log(
        `[streak] ${info.displayName}: +${award.coins} монет, +${award.xp} XP${award.isRepeat ? ' (повтор рубежа)' : ''}`,
      );
      emitEvent('twitch:watch-streak', {
        userId: info.userId,
        username: info.displayName || user,
        streakValue: streak,
        xpAwarded: award.xp,
        coinsAwarded: award.coins,
        isRepeat: award.isRepeat,
      });

      // XP зрителю с пересчётом уровня и стриму, как у приза рулетки; в чат о level-up пишет общий код
      if (award.xp > 0) {
        const reply = (text: string) => chat.say(channel, text);
        const xpAward = await awardBonusXp(viewer.id, award.xp);
        await showXpAward({ viewer, username: info.displayName }, xpAward, reply, await tryAddStreamXp(award.xp));
      }
    } catch (error) {
      await logError(`watch streak ${streak}`, error);
    }
  });
};
