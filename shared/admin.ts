// Общее для админки: что бот принимает и отдаёт по внутреннему API (`/internal/*` на порту сокета)
// и что показывает пульт эфира. Вызывает этот API только сервер Nuxt, уже проверив сессию стримера.
import { BOOST_CONFIG, TIMER_CONFIG } from './economy';
import {
  isRaidBossModifierId,
  RAID_BOSS_CONFIG,
  type RaidBossModifierId,
  type RaidBossTimerStatus,
} from './raidBoss';
import { TIMER_COLORS, TIMER_TITLE_MAX, type CounterPayload, type TaskPayload, type TimerColor, type TimerPayload, type XpBoostPayload } from './events';
export { parseCounterRequest, type CounterRequest } from './counter';
export { parseTaskRequest, type TaskRequest } from './task';

export const INTERNAL_PREFIX = '/internal';

// Секрет из .env годится, только если это не заглушка из .env.example и он достаточно длинный
export const SECRET_MIN_LENGTH = 32;
export const isUsableSecret = (value: string | undefined): value is string =>
  typeof value === 'string' && value.length >= SECRET_MIN_LENGTH && !value.startsWith('CHANGE_ME');

export type AdminStreamState = {
  // false — BOT_ENABLED != true: буст и тесты работают, розыгрыш нет
  botEnabled: boolean;
  chatConnected: boolean;
  // false — dev: бот не пишет в чат о бусте
  production: boolean;
  boost: XpBoostPayload | null;
  // Идущий или стоящий на паузе таймер; null — таймера нет
  timer: TimerPayload | null;
  // Текущая задача Focus / Task Chip; null — задачи нет
  task: TaskPayload;
  // Счётчик эфира; null — счётчик скрыт
  counter: CounterPayload;
  raidBoss: AdminRaidBoss;
  lottery: {
    running: boolean;
    // false — розыгрыш меняет только базу, VIP на Twitch не трогает (LOTTERY_TWITCH_VIP)
    twitchVip: boolean;
    // Ники держателей билетов
    tickets: string[];
    // Победители последнего розыгрыша (временные VIP). null — идёт розыгрыш: не раскрываем раньше сцены
    winners: string[] | null;
  };
};

export type AdminRaidBoss = {
  // Босс сейчас на арене (окно вступления или бой)
  active: boolean;
  // Вызывать босса, когда на канал пришёл рейд
  auto: boolean;
  // Раз за стрим, через TIMER_AFTER_MS эфира
  timer: boolean;
  // Что с отсчётом «раз за стрим»: выключен, ждёт эфира, идёт отсчёт, уже вызван
  timerStatus: RaidBossTimerStatus;
  // Награда за баллы создана ботом; null - её нет
  rewardId: string | null;
  rewardCost: number;
  // Активный ручной модификатор боя ('none' — обычный)
  modifier: RaidBossModifierId;
};

export type RaidBossRequest =
  | { action: 'start' }
  | { action: 'stop' }
  | { action: 'test'; fighters: number }
  | { action: 'settings'; auto?: boolean; timer?: boolean; modifier?: RaidBossModifierId }
  | { action: 'reward'; op: 'create' | 'remove' };

export const parseRaidBossRequest = (value: unknown): RaidBossRequest | null => {
  if (typeof value !== 'object' || value === null) return null;
  const { action, fighters, auto, timer, modifier, op } = value as Record<string, unknown>;
  if (action === 'start' || action === 'stop') return { action };
  if (action === 'test') {
    const { TEST_FIGHTERS_MIN: min, TEST_FIGHTERS_MAX: max } = RAID_BOSS_CONFIG;
    return typeof fighters === 'number' && Number.isInteger(fighters) && fighters >= min && fighters <= max
      ? { action, fighters }
      : null;
  }
  if (action === 'settings') {
    if ((auto !== undefined && typeof auto !== 'boolean') || (timer !== undefined && typeof timer !== 'boolean')) return null;
    if (modifier !== undefined && !isRaidBossModifierId(modifier)) return null;
    if (auto === undefined && timer === undefined && modifier === undefined) return null;
    return {
      action,
      ...(auto === undefined ? {} : { auto }),
      ...(timer === undefined ? {} : { timer }),
      ...(modifier === undefined ? {} : { modifier }),
    };
  }
  if (action === 'reward') return op === 'create' || op === 'remove' ? { action, op } : null;
  return null;
};

// Фолловеры канала из Twitch: для раздела «Зрители»
export type BotFollowers = { followers: { userId: string; followedAt: string }[] };

export type BoostRequest ={ action: 'start'; minutes: number } | { action: 'stop' };

export const parseBoostRequest = (value: unknown): BoostRequest | null => {
  if (typeof value !== 'object' || value === null) return null;
  const { action, minutes } = value as Record<string, unknown>;
  if (action === 'stop') return { action };
  if (action !== 'start' || typeof minutes !== 'number' || !Number.isInteger(minutes)) return null;
  if (minutes < BOOST_CONFIG.MIN_MINUTES || minutes > BOOST_CONFIG.MAX_MINUTES) return null;
  return { action, minutes };
};

export type TimerRequest =
  | { action: 'start'; minutes: number; title: string; color: TimerColor }
  | { action: 'pause' | 'resume' | 'stop' }
  | { action: 'adjust'; minutes: 1 | -1 };

const isTimerColor = (value: unknown): value is TimerColor =>
  typeof value === 'string' && (TIMER_COLORS as readonly string[]).includes(value);

export const parseTimerRequest = (value: unknown): TimerRequest | null => {
  if (typeof value !== 'object' || value === null) return null;
  const { action, minutes, title, color } = value as Record<string, unknown>;
  if (action === 'pause' || action === 'resume' || action === 'stop') return { action };
  if (action === 'adjust') return minutes === 1 || minutes === -1 ? { action, minutes } : null;
  if (action !== 'start' || typeof minutes !== 'number' || !Number.isInteger(minutes)) return null;
  if (minutes < 1 || minutes > TIMER_CONFIG.MAX_MINUTES) return null;
  if (title !== undefined && typeof title !== 'string') return null;
  if (color !== undefined && !isTimerColor(color)) return null;
  // Как у !timer: пустое название — «Timer», длинное обрезается, цвет по умолчанию синий
  return {
    action,
    minutes,
    title: (title ?? '').trim().slice(0, TIMER_TITLE_MAX) || 'Timer',
    color: color ?? 'blue',
  };
};

// Розыгрыш сбрасывает победителей, билеты и недельный XP, поэтому запрос без явного подтверждения не принимается
export const isLotteryRunRequest = (value: unknown): value is { confirm: true } =>
  typeof value === 'object' && value !== null && (value as Record<string, unknown>).confirm === true;
