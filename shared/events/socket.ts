import type { ChatMessagePayload, ChatReactionPayload, HeroChangedPayload, HeroXpGainPayload } from './chat';
import type {
  FollowPayload,
  RaidPayload,
  RewardRedeemPayload,
  SubPayload,
  BitsPayload,
  WatchStreakPayload,
  FishingChestPayload,
  UserLevelUpPayload,
  HeroLevelUpPayload,
  AchievementUnlockedPayload,
  AddVipPayload,
  GoldenBeerPayload,
} from './alerts';
import type { ShopShowPayload, LeaderboardShowPayload, ProfileShowPayload } from './cards';
import type {
  PendingInvitePayload,
  TowerFightPayload,
  RaidBossStartPayload,
  RaidBossJoinPayload,
  RaidBossFightPayload,
  RaidBossHitsPayload,
  RaidBossEndPayload,
  RaidBossCountdownPayload,
  RaidBossSyncPayload,
  LotteryDrawPayload,
  LotteryParticipantsPayload,
  LotteryTicketPayload,
  RouletteSpinResultPayload,
  JackpotPayload,
} from './games';
import type { CounterPayload, FollowGoalPayload, StreamStatePayload, TaskPayload, XpBoostPayload, TimerPayload } from './stream';
import type { MusicStatePayload } from './music';

// Контракты событий Socket.io: один файл для бота (сервер) и Nuxt (клиент).
// Сервер живёт в bot/ (bot/src/core/socket.ts), оверлей подключается к нему как клиент.
// Имена событий — «домен:действие», как в docs/spec.md, раздел 3.

// Сервер → оверлей
export type ServerToClientEvents = {
  'lottery:draw': (payload: LotteryDrawPayload) => void;
  'lottery:participants': (payload: LotteryParticipantsPayload) => void;
  'lottery:ticket': (payload: LotteryTicketPayload) => void;
  'roulette:spin-result': (payload: RouletteSpinResultPayload) => void;
  'stream:jackpot-updated': (payload: JackpotPayload) => void;
  'chat:message': (payload: ChatMessagePayload) => void;
  'chat:reaction': (payload: ChatReactionPayload) => void;
  'stream:xp-updated': (payload: StreamStatePayload) => void;
  'stream:xp-boost': (payload: XpBoostPayload | null) => void;
  'twitch:timer': (payload: TimerPayload) => void;
  'twitch:timer-stop': () => void;
  'twitch:follow-goal': (payload: FollowGoalPayload) => void;
  'stream:task': (payload: TaskPayload) => void;
  'stream:counter': (payload: CounterPayload) => void;
  'twitch:follow': (payload: FollowPayload) => void;
  'twitch:raid': (payload: RaidPayload) => void;
  'twitch:reward-redeem': (payload: RewardRedeemPayload) => void;
  'twitch:sub': (payload: SubPayload) => void;
  'twitch:bits': (payload: BitsPayload) => void;
  'twitch:watch-streak': (payload: WatchStreakPayload) => void;
  'fishing:chest': (payload: FishingChestPayload) => void;
  'user:level-up': (payload: UserLevelUpPayload) => void;
  'hero:level-up': (payload: HeroLevelUpPayload) => void;
  'achievement:unlocked': (payload: AchievementUnlockedPayload) => void;
  'twitch:golden-beer': (payload: GoldenBeerPayload) => void;
  'twitch:add-vip': (payload: AddVipPayload) => void;
  'profile:show': (payload: ProfileShowPayload) => void;
  'leaderboard:show': (payload: LeaderboardShowPayload) => void;
  'shop:show': (payload: ShopShowPayload) => void;
  'hero:changed': (payload: HeroChangedPayload) => void;
  'hero:xp-gain': (payload: HeroXpGainPayload) => void;
  'tower:fight': (payload: TowerFightPayload) => void;
  'invite:state': (payload: PendingInvitePayload) => void;
  'raid-boss:start': (payload: RaidBossStartPayload) => void;
  'raid-boss:join': (payload: RaidBossJoinPayload) => void;
  'raid-boss:fight': (payload: RaidBossFightPayload) => void;
  'raid-boss:hits': (payload: RaidBossHitsPayload) => void;
  'raid-boss:end': (payload: RaidBossEndPayload) => void;
  'raid-boss:countdown': (payload: RaidBossCountdownPayload) => void;
  'music:state': (payload: MusicStatePayload) => void;
};

export type DevAck = (result: { ok: boolean; reason?: string }) => void;

// Оверлей → сервер.
// `stream:get-system-state` и `stream:get-jackpot` — запрос состояния при подключении;
// null, если бот не смог прочитать базу.
// События `dev:*` принимаются только эмулятором (/dev/events) и только при DEV_EVENTS=true:
// сервер проверяет payload и рассылает его всем оверлеям, как будто событие прислал бот.
// В базу они ничего не пишут; `dev:stream-reset` и `dev:jackpot-reset` возвращают оверлеям значения
// из базы. `dev:roulette-spin` встаёт в ту же очередь вращений, что и настоящие спины.
export type ClientToServerEvents = {
  'stream:get-system-state': (ack: (state: StreamStatePayload | null) => void) => void;
  'stream:get-jackpot': (ack: (state: JackpotPayload | null) => void) => void;
  'stream:get-xp-boost': (ack: (state: XpBoostPayload | null) => void) => void;
  'raid-boss:get-countdown': (ack: (state: RaidBossCountdownPayload) => void) => void;
  'raid-boss:get-state': (ack: (state: RaidBossSyncPayload) => void) => void;
  'twitch:get-timer': (ack: (state: TimerPayload | null) => void) => void;
  'twitch:get-follow-goal': (ack: (state: FollowGoalPayload) => void) => void;
  'stream:get-task': (ack: (state: TaskPayload) => void) => void;
  'stream:get-counter': (ack: (state: CounterPayload) => void) => void;
  'music:get-state': (ack: (state: MusicStatePayload) => void) => void;
  'invite:get-state': (ack: (state: PendingInvitePayload) => void) => void;
  'dev:lottery-draw': (payload: unknown, ack?: DevAck) => void;
  'dev:lottery-participants': (payload: unknown, ack?: DevAck) => void;
  'dev:lottery-ticket': (payload: unknown, ack?: DevAck) => void;
  'dev:roulette-spin': (payload: unknown, ack?: DevAck) => void;
  'dev:tower-fight': (payload: unknown, ack?: DevAck) => void;
  'dev:invite': (payload: unknown, ack?: DevAck) => void;
  'dev:raid-boss': (payload: unknown, ack?: DevAck) => void;
  'dev:jackpot': (payload: unknown, ack?: DevAck) => void;
  'dev:jackpot-reset': (ack?: DevAck) => void;
  'dev:chat-message': (payload: unknown, ack?: DevAck) => void;
  'dev:chat-reaction': (payload: unknown, ack?: DevAck) => void;
  'dev:hero-changed': (payload: unknown, ack?: DevAck) => void;
  'dev:hero-xp-gain': (payload: unknown, ack?: DevAck) => void;
  'dev:stream-state': (payload: unknown, ack?: DevAck) => void;
  'dev:stream-reset': (ack?: DevAck) => void;
  'dev:xp-boost': (payload: unknown, ack?: DevAck) => void;
  'dev:xp-boost-reset': (ack?: DevAck) => void;
  'dev:timer': (payload: unknown, ack?: DevAck) => void;
  'dev:timer-stop': (ack?: DevAck) => void;
  'dev:timer-reset': (ack?: DevAck) => void;
  'dev:follow-goal': (payload: unknown, ack?: DevAck) => void;
  'dev:follow-goal-reset': (ack?: DevAck) => void;
  'dev:task': (payload: unknown, ack?: DevAck) => void;
  'dev:task-reset': (ack?: DevAck) => void;
  'dev:counter': (payload: unknown, ack?: DevAck) => void;
  'dev:counter-reset': (ack?: DevAck) => void;
  'dev:follow': (payload: unknown, ack?: DevAck) => void;
  'dev:raid': (payload: unknown, ack?: DevAck) => void;
  'dev:reward-redeem': (payload: unknown, ack?: DevAck) => void;
  'dev:sub': (payload: unknown, ack?: DevAck) => void;
  'dev:bits': (payload: unknown, ack?: DevAck) => void;
  'dev:watch-streak': (payload: unknown, ack?: DevAck) => void;
  'dev:fishing-chest': (payload: unknown, ack?: DevAck) => void;
  'dev:user-level-up': (payload: unknown, ack?: DevAck) => void;
  'dev:achievement': (payload: unknown, ack?: DevAck) => void;
  'dev:golden-beer': (payload: unknown, ack?: DevAck) => void;
  'dev:add-vip': (payload: unknown, ack?: DevAck) => void;
  'dev:profile': (payload: unknown, ack?: DevAck) => void;
  'dev:leaderboard': (payload: unknown, ack?: DevAck) => void;
  'dev:shop': (payload: unknown, ack?: DevAck) => void;
};

// Порт Socket.io-сервера бота. Один на dev и prod, если не задан SOCKET_PORT:
// чтобы запускать оба окружения на одной машине, разведите порты в .env.*.
export const DEFAULT_SOCKET_PORT = 3002;

export const resolveSocketPort = (raw: string | undefined): number => {
  const port = Number(raw);
  return Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_SOCKET_PORT;
};
