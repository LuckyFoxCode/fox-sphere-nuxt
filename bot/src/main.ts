import { ChatClient } from '@twurple/chat';
import { createAdminActions, type LiveBot } from './admin/admin';
import { createAnnouncer } from './twitch/announcements';
import { createAuth } from './twitch/auth';
import { createBadgeResolver } from './twitch/badges';
import { createChatReactions } from './twitch/reactions';
import { getJackpot } from './economy/bank';
import { createBotOverlayChat } from './twitch/botMessages';
import { createRegistry } from './commands';
import { createLotteryRunner, playLotteryScene, playParticipants } from './commands/lottery';
import { config } from './core/config';
import { startEventSub } from './twitch/eventsub';
import { createRaidBossReward } from './twitch/raidBossReward';
import { createMusicReward } from './twitch/musicReward';
import { getRaidBossCountdown, startRaidBossTimer } from './stream/raidBossTimer';
import { configureMusicHooks, getMusicOverlayState, initMusicOnBoot } from './stream/music';
import { createFollowerChecker, createFollowerList, startFollowerSync } from './twitch/followers';
import { createFollowGoalSync } from './twitch/followGoal';
import { startLanguageSync } from './core/language';
import { prisma } from './core/db';
import { installCrashGuards, pruneErrorLog } from './core/errorLog';
import { emitEvent, startSocketServer, stopSocketServer } from './core/socket';
import { createSpinStage } from './games/spinStage';
import { getStreamState } from './stream/stream';
import { getActiveTimer } from './stream/streamTimer';
import { getFocusTask } from './stream/focusTask';
import { getStreamCounter } from './stream/streamCounter';
import { getActiveXpBoost } from './economy/xpBoost';
import { awardBonusXp } from './economy/viewers';
import { configureRaidBoss, getRaidBossState, startRaidBoss } from './games/raidBoss';
import { getRaidBossSettings } from './games/raidBossSettings';
import { createAlertHandlers } from './live/alerts';
import { registerChatHandlers } from './live/chat';
import { createXpHelpers } from './live/xp';

// Непойманная ошибка не должна молча класть бота: пишем в журнал, при тяжёлой ошибке перезапускаемся (systemd)
installCrashGuards(async () => {
  await stopSocketServer();
  await prisma.$disconnect();
});
await pruneErrorLog();
setInterval(() => void pruneErrorLog(), 24 * 3600_000).unref();

// Одна очередь вращений на настоящие спины и эмулятор
const playSpin = createSpinStage();

// Заполняется ниже, когда бот включён: пульту админки для розыгрыша и фраз в чат нужен Twitch
let liveBot: LiveBot | null = null;
let getFollowGoal = (): ReturnType<ReturnType<typeof createFollowGoalSync>['getCurrent']> => null;

await startLanguageSync();
await initMusicOnBoot();

await startSocketServer({
  getStreamState,
  getJackpot,
  getXpBoost: getActiveXpBoost,
  getTimer: getActiveTimer,
  getTask: getFocusTask,
  getCounter: getStreamCounter,
  getRaidBossCountdown,
  getRaidBossState,
  getFollowGoal: () => getFollowGoal(),
  getMusicState: getMusicOverlayState,
  playDevSpin: (result) => {
    // Эмулятор базу не трогает: банк в конце — тот, что пришёл в событии
    void playSpin(
      async () => result,
      async () => emitEvent('stream:jackpot-updated', { jackpotTotal: result.jackpotTotalAfter }),
    ).catch((error: unknown) => console.error('[spin] эмуляция вращения не удалась:', error));
  },
  // Эмулятор рейд-босса: придуманные бойцы, ни выплат, ни чата
  playDevRaidBoss: (fighters) =>
    startRaidBoss({ source: { kind: 'admin', by: null }, test: { fighters } }).status === 'started',
  // Эмулятор лотереи: сцена и список встают в ту же очередь, что и рулетка; база и Twitch не трогаются
  playDevLottery: playLotteryScene,
  playDevParticipants: playParticipants,
  admin: createAdminActions(() => liveBot),
});

if (!config.enabled) {
  console.log('[bot] BOT_ENABLED != true — бот выключен (так задумано для dev).');
  // Процесс жив за счёт Socket.io-сервера (эмулятор событий работает и без Twitch)
  const shutdownIdle = async () => {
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
  const reactions = createChatReactions(api, config.streamerId);
  reactions.start();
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

  const announcer = createAnnouncer({
    api,
    botUserId,
    broadcasterId: config.streamerId,
    onAnnouncementSent: (text, announceColor) =>
      showBotMessage(text, { isAnnouncement: true, announceColor }),
  });

  const xp = createXpHelpers({ chat, channel, showBotMessage });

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
  const raidBossReward = createRaidBossReward(api, ensureBroadcaster);
  const musicReward = createMusicReward(api, ensureBroadcaster);
  configureMusicHooks({ settle: musicReward.settle });
  const followerSync = startFollowerSync(api, ensureBroadcaster);
  const followGoal = createFollowGoalSync(api, ensureBroadcaster);
  getFollowGoal = followGoal.getCurrent;
  followGoal.start();
  liveBot = {
    isChatConnected: () => chat.isConnected,
    say,
    lottery,
    followers: createFollowerList(api, ensureBroadcaster),
    syncFollowers: followerSync.syncNow,
    raidBossReward,
    musicReward,
  };

  configureRaidBoss({ say });
  void getRaidBossSettings().catch((error: unknown) => {
    console.error('[raid-boss] не удалось загрузить настройки:', error);
  });

  const registry = createRegistry({
    prefix: config.prefix,
    playSpin,
    api,
    streamerId: config.streamerId,
    ensureBroadcaster,
    announce: announcer.announce,
    lottery,
    awardPrizeXp: async ({ viewer, displayName, reply }, amount) => {
      const award = await awardBonusXp(viewer.id, amount);
      const stream = await xp.tryAddStreamXp(amount);
      return () => xp.showXpAward({ viewer, username: displayName }, award, reply, stream);
    },
  });

  // Цвет ника для карточек по наградам: у события награды его нет, берём из последнего сообщения зрителя.
  // Один канал: ключ — twitchId, карта живёт в процессе и денег не хранит
  const lastColor = new Map<string, string>();

  registerChatHandlers({
    chat,
    channel,
    showBotMessage,
    isFollower,
    badges,
    reactions,
    registry,
    noXpIds,
    lastColor,
    xp,
  });

  const eventSub = startEventSub({
    api,
    streamerId: config.streamerId,
    ensureBroadcaster,
    ...createAlertHandlers({ chat, channel, showBotMessage, isFollower, announcer, lastColor, raidBossReward, musicReward }),
    onGoalBegin: followGoal.handleGoalUpdate,
    onGoalProgress: followGoal.handleGoalUpdate,
    onGoalEnd: followGoal.handleGoalEnd,
  });

  // Босс «раз за стрим»: только на боевом канале, в dev на тот же эфир уже смотрит боевой бот.
  // Исключение - проверка без Twitch: RAID_BOSS_TIMER_TEST_MINUTES
  const raidBossTimer = config.isProduction || config.raidBossTimerTestMinutes > 0 ? startRaidBossTimer(api) : null;

  await chat.connect();

  const shutdown = async () => {
    eventSub.stop();
    reactions.stop();
    followerSync.stop();
    followGoal.stop();
    raidBossTimer?.stop();
    chat.quit();
    await stopSocketServer();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
