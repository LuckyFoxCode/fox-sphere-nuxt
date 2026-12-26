import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '#shared/events';

export type OverlaySocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// Клиент Socket.io к серверу бота. Соединение открывает страница (`$socket.connect()`),
// переподключение — встроенное: после обрыва пробуем снова каждые 1–5 с, без лимита попыток.
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const url =
    config.public.socketUrl || `${location.protocol}//${location.hostname}:${config.public.socketPort}`;

  const socket: OverlaySocket = io(url, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  const app = useAppStore();
  socket.on('connect', () => (app.connection = 'connected'));
  socket.on('disconnect', () => (app.connection = 'disconnected'));
  socket.on('connect_error', () => (app.connection = 'disconnected'));
  socket.on('chat:message', useChatStore().onMessage);
  socket.on('chat:reaction', useReactionsStore().onReaction);
  const heroes = useHeroesStore();
  socket.on('chat:message', heroes.onMessage);
  socket.on('hero:changed', heroes.onHeroChanged);
  socket.on('hero:xp-gain', heroes.onXpGain);
  const stream = useStreamStore();
  socket.on('connect', () => stream.sync(socket));
  socket.on('stream:xp-updated', stream.onUpdate);
  const boost = useBoostStore();
  socket.on('connect', () => boost.sync(socket));
  socket.on('stream:xp-boost', boost.onUpdate);
  const timer = useTimerStore();
  socket.on('connect', () => timer.sync(socket));
  socket.on('twitch:timer', timer.onStart);
  socket.on('twitch:timer-stop', timer.onStop);
  const followGoal = useFollowGoalStore();
  socket.on('connect', () => followGoal.sync(socket));
  socket.on('twitch:follow-goal', followGoal.onUpdate);
  const task = useTaskStore();
  socket.on('connect', () => task.sync(socket));
  socket.on('stream:task', task.onUpdate);
  const counter = useCounterStore();
  socket.on('connect', () => counter.sync(socket));
  socket.on('stream:counter', counter.onUpdate);
  const music = useMusicStore();
  socket.on('connect', () => music.sync(socket));
  socket.on('music:state', music.onUpdate);
  const bank = useBankStore();
  socket.on('connect', () => bank.sync(socket));
  socket.on('stream:jackpot-updated', bank.onUpdate);
  socket.on('roulette:spin-result', useRouletteStore().onSpin);
  socket.on('profile:show', useProfileStore().onShow);
  socket.on('leaderboard:show', useLeaderboardStore().onShow);
  socket.on('shop:show', useShopStore().onShow);
  socket.on('tower:fight', useTowerStore().onFight);
  const invite = useInviteStore();
  socket.on('connect', () => invite.sync(socket));
  socket.on('invite:state', invite.onUpdate);
  const raidBossCountdown = useRaidBossCountdownStore();
  socket.on('connect', () => raidBossCountdown.sync(socket));
  socket.on('raid-boss:countdown', raidBossCountdown.onUpdate);
  const raidBoss = useRaidBossStore();
  socket.on('connect', () => raidBoss.sync(socket));
  socket.on('raid-boss:start', raidBoss.onStart);
  socket.on('raid-boss:join', raidBoss.onJoin);
  socket.on('raid-boss:fight', raidBoss.onFight);
  socket.on('raid-boss:hits', raidBoss.onHits);
  socket.on('raid-boss:end', raidBoss.onEnd);
  const lottery = useLotteryStore();
  socket.on('lottery:draw', lottery.onDraw);
  socket.on('lottery:participants', lottery.onParticipants);
  const alerts = useAlertsStore();
  socket.on('twitch:follow', alerts.onFollow);
  socket.on('twitch:raid', alerts.onRaid);
  socket.on('twitch:reward-redeem', alerts.onRewardRedeem);
  socket.on('twitch:sub', alerts.onSub);
  socket.on('twitch:bits', alerts.onBits);
  socket.on('twitch:watch-streak', alerts.onWatchStreak);
  socket.on('fishing:chest', alerts.onFishingChest);
  socket.on('twitch:golden-beer', alerts.onGoldenBeer);
  socket.on('user:level-up', alerts.onLevelUp);
  socket.on('hero:level-up', alerts.onHeroLevelUp);
  socket.on('achievement:unlocked', alerts.onAchievement);
  socket.on('twitch:add-vip', alerts.onAddVip);
  socket.on('lottery:ticket', alerts.onLotteryTicket);

  return { provide: { socket } };
});
