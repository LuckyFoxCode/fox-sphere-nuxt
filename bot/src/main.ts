import { ChatClient, type ChatMessage, type UserNotice } from '@twurple/chat';
import { createAdminActions, type LiveBot } from './admin/admin';
import { createAnnouncer } from './twitch/announcements';
import { createAuth } from './twitch/auth';
import { createBadgeResolver } from './twitch/badges';
import { getJackpot } from './economy/bank';
import { createBotOverlayChat } from './twitch/botMessages';
import { createRegistry } from './commands';
import { buildProfilePayload } from './commands/profile';
import { createLotteryRunner, playLotteryScene, playParticipants } from './commands/lottery';
import { config } from './core/config';
import { startEventSub } from './twitch/eventsub';
import { createFollowerChecker, createFollowerList } from './twitch/followers';
import { buildLeaderboard, rankOf } from './economy/leaderboard';
import { language, messages, startLanguageSync } from './core/language';
import { awardLotteryXp } from './games/lottery';
import { awardWatchStreak } from './economy/watchStreak';
import { getNowPlaying, startMusicReader } from './stream/music/index';
import { prisma } from './core/db';
import { coinExchangeOf, specialRewardOf } from './twitch/rewards';
import { exchangePointsForCoins } from './economy/exchange';
import { emitEvent, startSocketServer, stopSocketServer } from './core/socket';
import { createSpinStage } from './games/spinStage';
import { addStreamXp, getStreamState } from './stream/stream';
import { getActiveTimer } from './stream/streamTimer';
import { getActiveXpBoost, startAutoXpBoost } from './economy/xpBoost';
import type { ChatMessagePayload, RewardRedeemPayload } from '../../shared/events';
import { COIN_EXCHANGE_PACKAGES, type SpecialReward } from '../../shared/economy';
import type { Viewer } from '../../generated/prisma/client';
import { DEFAULT_HERO_ID } from '../../shared/heroes';
import { getActiveHeroId } from './economy/heroes';
import { awardBonusXp, awardMessageXp, ensureViewer } from './economy/viewers';

// Одна очередь вращений на настоящие спины и эмулятор
const playSpin = createSpinStage();

// Заполняется ниже, когда бот включён: пульту админки для розыгрыша и фраз в чат нужен Twitch
let liveBot: LiveBot | null = null;

await startLanguageSync();

await startSocketServer({
  getStreamState,
  getJackpot,
  getXpBoost: getActiveXpBoost,
  getTimer: getActiveTimer,
  getMusic: getNowPlaying,
  playDevSpin: (result) => {
    // Эмулятор базу не трогает: банк в конце — тот, что пришёл в событии
    void playSpin(
      async () => result,
      async () => emitEvent('stream:jackpot-updated', { jackpotTotal: result.jackpotTotalAfter }),
    ).catch((error: unknown) => console.error('[spin] эмуляция вращения не удалась:', error));
  },
  // Эмулятор лотереи: сцена и список встают в ту же очередь, что и рулетка; база и Twitch не трогаются
  playDevLottery: playLotteryScene,
  playDevParticipants: playParticipants,
  admin: createAdminActions(() => liveBot),
});

// Виджет «сейчас играет» не зависит от Twitch: читатель работает и при BOT_ENABLED=false
const musicReader = startMusicReader({ onState: (state) => emitEvent('music:now-playing', state) });

if (!config.enabled) {
  console.log('[bot] BOT_ENABLED != true — бот выключен (так задумано для dev).');
  // Процесс жив за счёт Socket.io-сервера (эмулятор событий работает и без Twitch)
  const shutdownIdle = async () => {
    musicReader.stop();
    await stopSocketServer();
    process.exit(0);
  };
  process.on('SIGINT', shutdownIdle);
  process.on('SIGTERM', shutdownIdle);
} else {
  const channel = config.channelName();
  console.log(`[bot] включён. Канал: #${channel}, база: ${process.env.DATABASE_URL}`);

  const { authProvider, api, botUserId, ensureBroadcaster } = await createAuth();
  const isFollower = createFollowerChecker(api, ensureBroadcaster);
  const badges = createBadgeResolver(api, config.streamerId);
  void badges.load();
  const chat = new ChatClient({ authProvider, channels: [channel] });

  const showBotMessage = createBotOverlayChat({
    api,
    botUserId,
    streamerId: config.streamerId,
    ensureBroadcaster,
    badgeUrls: badges.urls,
  });

  const sameAsStreamer = config.streamerId !== '' && botUserId === config.streamerId;
  console.log(
    `[bot] аккаунт бота: id ${botUserId}${sameAsStreamer ? ' (тот же, что у стримера)' : ''}, ` +
      `префикс команд: "${config.prefix}"`,
  );

  // Как в старом боте: аккаунты стримера и бота не получают XP за сообщения
  const noXpIds = new Set([config.streamerId, config.botId, botUserId].filter(Boolean));

  // Общая часть payload `chat:message`; роли и бейджи дописываются по месту
  const baseChatPayload = (
    msg: ChatMessage | UserNotice,
    text: string,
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
    isAction: false,
  });

  chat.onConnect(() => console.log('[bot] подключён к IRC Twitch'));
  chat.onJoin((joined) => console.log(`[bot] зашёл в чат ${joined}, слушаю сообщения`));
  chat.onJoinFailure((joined, reason) => console.error(`[bot] не удалось зайти в ${joined}: ${reason}`));
  chat.onAuthenticationFailure((text) => {
    console.error(`[bot] чат отклонил вход: ${text}. Авторизуйте бота заново (${config.loginUrl}).`);
  });

  // Twitch принял say(), но может отклонить само сообщение (бан, режим «только фолловеры», повтор)
  chat.onMessageFailed((_channel, reason) => console.error(`[bot] Twitch отклонил сообщение: ${reason}`));
  chat.onMessageRatelimit((_channel, text) => console.error(`[bot] лимит сообщений Twitch: ${text}`));
  chat.onNoPermission((_channel, text) => console.error(`[bot] нет прав на отправку: ${text}`));

  const announceStreamLevel = async (lvl: number) => {
    console.log(`[stream] стрим достиг уровня ${lvl}`);
    // Как в старом боте: в dev только лог
    if (!config.isProduction) return;
    const text = messages().streamLevelUp(lvl);
    await chat.say(channel, text);
    await showBotMessage(text);
  };

  const announcer = createAnnouncer({
    api,
    botUserId,
    broadcasterId: config.streamerId,
    onAnnouncementSent: (text, announceColor) =>
      showBotMessage(text, { isAnnouncement: true, announceColor }),
  });

  const announceViewerLevel = async (username: string, lvl: number, reply: (text: string) => Promise<void>) => {
    // Как в старом боте: в dev только лог, чтобы не поздравлять вторым после боевого
    if (!config.isProduction) {
      console.log(`[xp] dev: ${username} достиг(ла) уровня ${lvl}, в чат не отправляется`);
      return;
    }
    await reply(messages().levelUp(username, lvl));
  };

  // Сбой героя или сокета не должен съесть сообщение о level-up в чат
  const showViewerLevelUp = async (
    { viewer, username }: { viewer: Viewer; username: string },
    award: { lvl: number; fromLvl: number; totalXp: number },
  ) => {
    try {
      const heroId = await getActiveHeroId(viewer.id);
      const hero = await prisma.viewerHero.findUnique({
        where: { viewerId_heroId: { viewerId: viewer.id, heroId } },
      });
      emitEvent('user:level-up', {
        userId: viewer.twitchId,
        username,
        newLevel: award.lvl,
        fromLevel: award.fromLvl,
        xp: award.totalXp,
        heroId,
        heroLevel: hero?.level ?? 1,
      });
    } catch (error) {
      console.error(`[xp] наклейка level-up для ${username} не показана:`, error);
    }
  };

  // После начисления XP: шапка стрима и сообщения о новых уровнях в чат
  const showXpAward = async (
    who: { viewer: Viewer; username: string },
    award: { lvl: number; fromLvl: number; totalXp: number; leveledUp: boolean },
    reply: (text: string) => Promise<void>,
    stream: Awaited<ReturnType<typeof addStreamXp>> | null,
  ) => {
    if (stream) emitEvent('stream:xp-updated', stream.state);

    if (award.leveledUp) {
      // Наклейка на оверлее, из любого источника XP и в любом окружении (в dev в чат не пишем, а наклейка нужна)
      await showViewerLevelUp(who, award);
      await announceViewerLevel(who.username, award.lvl, reply);
    }
    if (stream?.leveledUp) {
      // Как в старом боте: новый уровень стрима включает буст на 30 минут, если другого нет
      await startAutoXpBoost().catch((error: unknown) =>
        console.error('[xpboost] авто-буст не включился:', error),
      );
      await announceStreamLevel(stream.state.lvl);
    }
  };

  // Ошибка XP стрима не должна съедать сообщение о level-up зрителя
  const tryAddStreamXp = (amount: number) =>
    addStreamXp(amount).catch((error: unknown) => {
      console.error('[stream] не удалось начислить XP стриму:', error);
      return null;
    });

  // Обычное сообщение в чат канала (не ответ на команду): в чате и в виджете чата на оверлее
  const say = async (text: string) => {
    console.log(`[bot] в чат: ${text}`);
    await chat.say(channel, text);
    await showBotMessage(text);
  };

  // Розыгрыш один на команду `!runlottery` и кнопку в админке
  const lottery = createLotteryRunner({
    api,
    streamerId: config.streamerId,
    ensureBroadcaster,
    announce: announcer.announce,
    say,
    twitchVip: config.lotteryTwitchVip,
  });
  liveBot = {
    isChatConnected: () => chat.isConnected,
    say,
    lottery,
    followers: createFollowerList(api, ensureBroadcaster),
  };

  const registry = createRegistry({
    prefix: config.prefix,
    playSpin,
    api,
    streamerId: config.streamerId,
    ensureBroadcaster,
    announce: announcer.announce,
    lottery,
    awardPrizeXp: async ({ viewer, displayName, reply }, xp) => {
      const award = await awardBonusXp(viewer.id, xp);
      const stream = await tryAddStreamXp(xp);
      return () => showXpAward({ viewer, username: displayName }, award, reply, stream);
    },
  });

  // +1 недельный XP за сообщение; на сотом выдаётся билет. Сбой здесь не должен съесть обычный XP
  const countLotteryTicket = async (displayName: string, userId: string, viewer: Viewer) => {
    try {
      if ((await awardLotteryXp(viewer)) !== 'ticket') return;
      console.log(`[lottery] ${displayName} получает билет`);
      emitEvent('lottery:ticket', { userId, username: displayName, lang: language() });
      // Как в старом боте: в dev только оверлей, в чат пишет боевой бот
      if (!config.isProduction) return;
      const text = messages().lottery.ticketEarned(displayName);
      await chat.say(channel, text);
      await showBotMessage(text);
    } catch (error) {
      console.error(`[lottery] недельный XP для ${displayName} не начислен:`, error);
    }
  };

  // Цвет ника для карточек по наградам: у события награды его нет, берём из последнего сообщения зрителя.
  // Один канал: ключ — twitchId, карта живёт в процессе и денег не хранит
  const lastColor = new Map<string, string>();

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

  chat.onMessage(async (_channel, _user, text, msg) => {
    const info = msg.userInfo;
    lastColor.set(info.userId, info.color || '#9146FF');
    console.log(`[chat] ${info.displayName}: ${text}`);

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

      // В чат оверлея сообщение уходит до команд, чтобы ответ бота шёл следом, а не раньше
      emitEvent('chat:message', {
        ...baseChatPayload(msg, text),
        badges: badges.urls(info.badges),
        userLvl: viewer.lvl,
        isMod: roles.isMod,
        isFollower: roles.isFollower,
        isFounder: viewer.isFounder,
        isSubscriber: roles.isSubscriber,
        isVip: roles.isVip,
        isPermanentVip: viewer.isPermanentVip || viewer.isLuckyVip,
        isBroadcaster: roles.isBroadcaster,
        isBot: config.botId !== '' && info.userId === config.botId,
        // Сбой базы не должен убирать героя с экрана: при ошибке берём бесплатного, а ошибку пишем в лог
        hero: {
          heroId: await getActiveHeroId(viewer.id).catch((error: unknown) => {
            console.error(`[hero] герой ${info.displayName} не определён, беру ${DEFAULT_HERO_ID}:`, error);
            return DEFAULT_HERO_ID;
          }),
        },
      });
      const reply = async (answer: string) => {
        console.log(`[bot] ответ: ${answer}`);
        await chat.say(channel, answer, { replyTo: msg });
        await showBotMessage(answer);
      };

      const isCommand = await registry.dispatch(text, (args) => ({
        viewer,
        displayName: info.displayName,
        color: info.color || '#9146FF',
        roles,
        args,
        reply,
      }));
      if (isCommand) console.log(`[bot] команда от ${info.displayName} обработана`);

      // msg.channelId — id канала из самого сообщения: стример отсеется и без TWITCH_USER_ID
      if (info.userId === msg.channelId || noXpIds.has(info.userId)) return;

      // Недельный XP лотереи считается отдельно от обычного: свой кулдаун, без ролей и буста
      await countLotteryTicket(info.displayName, info.userId, viewer);

      const result = await awardMessageXp(viewer, roles);
      if (result.status === 'cooldown') {
        console.log(`[xp] ${info.displayName}: кулдаун, ещё ${Math.ceil(result.waitMs / 1000)} с`);
      } else {
        console.log(
          `[xp] ${info.displayName}: +${result.xp} XP ` +
            `(${roles.isBroadcaster ? 'стример' : roles.isSubscriber ? 'саб' : roles.isFollower ? 'фолловер' : 'зритель'}${roles.isVip ? ', VIP' : ''}) ` +
            `(всего XP ${result.totalXp}, уровень ${result.lvl})`,
        );
        // Тот же XP идёт стриму
        await showXpAward({ viewer, username: info.displayName }, result, reply, await tryAddStreamXp(result.xp));
      }
    } catch (error) {
      console.error('[bot] ошибка обработки сообщения:', error);
    }
  });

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
          heroId: await getActiveHeroId(viewer.id).catch((error: unknown) => {
            console.error(`[hero] герой ${info.displayName} не определён, беру ${DEFAULT_HERO_ID}:`, error);
            return DEFAULT_HERO_ID;
          }),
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
      console.error(`[streak] рубеж ${streak} для ${info.displayName} не обработан:`, error);
    }
  });

  // Алерты: в оверлей событие уходит всегда, а в чат отвечает только prod
  const eventSub = startEventSub({
    api,
    streamerId: config.streamerId,
    ensureBroadcaster,
    onFollow: async (follow) => {
      console.log(`[follow] ${follow.username}`);
      emitEvent('twitch:follow', follow);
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
    },
    onRewardRedeem: async (reward) => {
      console.log(`[reward] ${reward.username}: ${reward.rewardTitle}`);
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
  });

  await chat.connect();

  const shutdown = async () => {
    eventSub.stop();
    chat.quit();
    musicReader.stop();
    await stopSocketServer();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
