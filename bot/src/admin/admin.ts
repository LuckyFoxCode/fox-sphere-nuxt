// Действия пульта эфира: те же функции, что у команд чата (!xpboost, !runlottery), плюс тестовые алерты.
// Проверку сессии стримера делает Nuxt, проверку секрета и формы запроса — internal.ts.
import type { AdminStreamState, BotFollowers } from '../../../shared/admin';
import { BOOST_CONFIG } from '../../../shared/economy';
import { RAID_BOSS_CONFIG } from '../../../shared/raidBoss';
import { emitTestEvent } from '../../../shared/testEvents';
import type { LotteryRunner } from '../commands/lottery';
import { config } from '../core/config';
import { prisma } from '../core/db';
import { AdminError, type AdminActions } from '../core/internal';
import { language, messages } from '../core/language';
import { getLotteryWinners, getTicketHolders } from '../games/lottery';
import { cancelRaidBoss, isRaidBossActive, startRaidBoss } from '../games/raidBoss';
import { getRaidBossTimerStatus, refreshRaidBossTimer } from '../stream/raidBossTimer';
import { getRaidBossSettings, saveRaidBossSettings } from '../games/raidBossSettings';
import { emitEvent } from '../core/socket';
import { adjustTimer, getActiveTimer, pauseTimer, resumeTimer, startTimer, stopTimer } from '../stream/streamTimer';
import { activateXpBoost, cancelXpBoost, getActiveXpBoost } from '../economy/xpBoost';

// То, что есть только у включённого бота (BOT_ENABLED=true): чат Twitch, розыгрыш и API Twitch
export type LiveBot = {
  isChatConnected: () => boolean;
  say: (text: string) => Promise<void>;
  lottery: LotteryRunner;
  // null — нет токена стримера
  followers: () => Promise<BotFollowers['followers'] | null>;
  // Ручная сверка фолловеров с Twitch в базу; null — нет токена стримера
  syncFollowers: () => Promise<{ skipped: true; reason: string } | { skipped: false } | null>;
  // Награда за баллы, которой зритель вызывает рейд-босса
  raidBossReward: { create: () => Promise<string>; remove: () => Promise<void> };
};

export const createAdminActions = (live: () => LiveBot | null): AdminActions => {
  // Ник для фразы в чате, как у ответа на команду: из базы, иначе название канала
  const streamerName = async (): Promise<string> => {
    const viewer = config.streamerId
      ? await prisma.viewer.findUnique({ where: { twitchId: config.streamerId }, select: { username: true } })
      : null;
    return viewer?.username ?? config.channelName();
  };

  // В чат пишет только prod. Буст уже включён или выключен, поэтому сбой чата не делает действие неудачным
  const tellChat = async (text: (name: string) => string): Promise<void> => {
    const bot = live();
    if (!config.isProduction || !bot?.isChatConnected()) {
      console.log('[admin] сообщение о бусте в чат не отправляется (dev или бот не в чате)');
      return;
    }
    try {
      await bot.say(text(await streamerName()));
    } catch (error) {
      console.error('[admin] не удалось написать в чат:', error);
    }
  };

  return {
    getState: async (): Promise<AdminStreamState> => {
      const bot = live();
      const running = bot?.lottery.isRunning() ?? false;
      const [boost, timer, tickets, winners, raidBoss, raidBossTimer] = await Promise.all([
        getActiveXpBoost(),
        getActiveTimer(),
        getTicketHolders(),
        getLotteryWinners(),
        getRaidBossSettings(),
        getRaidBossTimerStatus(),
      ]);
      return {
        botEnabled: bot !== null,
        chatConnected: bot?.isChatConnected() ?? false,
        production: config.isProduction,
        boost,
        timer,
        raidBoss: {
          active: isRaidBossActive(),
          auto: raidBoss.auto,
          timer: raidBoss.timer,
          timerStatus: raidBossTimer,
          rewardId: raidBoss.rewardId,
          rewardCost: RAID_BOSS_CONFIG.POINTS_COST,
        },
        lottery: {
          running,
          twitchVip: config.lotteryTwitchVip,
          tickets: tickets.map((person) => person.username),
          winners: running ? null : winners.map((person) => person.username),
        },
      };
    },

    getFollowers: async (): Promise<BotFollowers> => {
      const bot = live();
      if (!bot) throw new AdminError(409, 'бот выключен (BOT_ENABLED)');
      const followers = await bot.followers().catch((error: unknown) => {
        console.error('[admin] не удалось получить фолловеров:', error);
        throw new AdminError(502, 'Twitch не отдал список фолловеров, подробности в логе бота');
      });
      if (!followers) throw new AdminError(409, 'нет входа стримера: откройте /auth/twitch/broadcaster/login');
      return { followers };
    },

    syncFollowers: async () => {
      const bot = live();
      if (!bot) throw new AdminError(409, 'бот выключен (BOT_ENABLED)');
      const result = await bot.syncFollowers().catch((error: unknown) => {
        console.error('[admin] не удалось сверить фолловеров:', error);
        const msg = error instanceof Error ? error.message : 'Twitch не отдал список фолловеров, подробности в логе бота';
        throw new AdminError(502, msg);
      });
      if (!result) throw new AdminError(409, 'нет входа стримера: откройте /auth/twitch/broadcaster/login');
      if (result.skipped) {
        throw new AdminError(502, 'Twitch вернул подозрительный список фолловеров, база не изменена');
      }
    },

    setBoost: async (request) => {
      if (request.action === 'stop') {
        if (!(await getActiveXpBoost())) throw new AdminError(409, 'буст сейчас не идёт');
        await cancelXpBoost();
        console.log('[admin] буст XP выключен');
        await tellChat((name) => messages().xpBoost.cancelled(name));
        return;
      }
      await activateXpBoost(request.minutes);
      console.log(`[admin] буст XP включён на ${request.minutes} мин`);
      await tellChat((name) => messages().xpBoost.started(name, request.minutes, BOOST_CONFIG.MULTIPLIER));
    },

    setTimer: async (request) => {
      if (request.action === 'start') {
        await startTimer({ minutes: request.minutes, color: request.color, title: request.title });
        console.log(`[admin] таймер "${request.title}" (${request.color}) запущен на ${request.minutes} мин`);
        return;
      }
      if (request.action === 'stop') {
        if (!(await getActiveTimer())) throw new AdminError(409, 'таймер сейчас не идёт');
        await stopTimer();
        console.log('[admin] таймер остановлен');
        return;
      }
      const done =
        request.action === 'adjust'
          ? await adjustTimer(request.minutes)
          : request.action === 'pause'
            ? await pauseTimer()
            : await resumeTimer();
      if (done) {
        console.log(`[admin] таймер: ${request.action}`);
        return;
      }
      throw new AdminError(
        409,
        request.action === 'adjust'
          ? 'таймер не идёт или после правки остался бы меньше секунды (или больше суток)'
          : request.action === 'pause'
            ? 'таймер не идёт или уже на паузе'
            : 'таймер не стоит на паузе',
      );
    },

    setRaidBoss: async (request) => {
      if (request.action === 'start' || request.action === 'test') {
        const result = startRaidBoss({
          source: { kind: 'admin', by: null },
          ...(request.action === 'test' ? { test: { fighters: request.fighters } } : {}),
        });
        if (result.status === 'busy') throw new AdminError(409, 'босс уже на арене');
        console.log(`[admin] рейд-босс ${request.action === 'test' ? 'на проверку' : 'вызван'}: ${result.bossName}`);
        return;
      }
      if (request.action === 'stop') {
        if (!cancelRaidBoss()) throw new AdminError(409, 'на арене нет босса');
        console.log('[admin] рейд-босс остановлен');
        return;
      }
      if (request.action === 'settings') {
        await saveRaidBossSettings({
          ...(request.auto === undefined ? {} : { auto: request.auto }),
          ...(request.timer === undefined ? {} : { timer: request.timer }),
        });
        console.log(`[admin] настройки рейд-босса: ${JSON.stringify({ auto: request.auto, timer: request.timer })}`);
        // Тумблер «раз за стрим»: сразу узнать, идёт ли эфир, и показать отсчёт
        if (request.timer !== undefined) await refreshRaidBossTimer();
        return;
      }
      const bot = live();
      if (!bot) throw new AdminError(409, 'бот выключен (BOT_ENABLED): награду за баллы создать нельзя');
      try {
        if (request.op === 'create') await bot.raidBossReward.create();
        else await bot.raidBossReward.remove();
      } catch (error) {
        console.error('[admin] награда за баллы рейд-босса:', error);
        throw new AdminError(502, error instanceof Error ? error.message : 'Twitch не принял запрос');
      }
      console.log(`[admin] награда за баллы рейд-босса: ${request.op}`);
    },

    runLottery: () => {
      const bot = live();
      if (!bot) throw new AdminError(409, 'бот выключен (BOT_ENABLED), розыгрыш запустить нельзя');
      // Розыгрыш меняет базу раньше, чем пишет в чат: без чата не начинаем
      if (!bot.isChatConnected()) throw new AdminError(409, 'бот ещё не подключён к чату, попробуйте через минуту');
      if (!bot.lottery.start()) throw new AdminError(409, 'розыгрыш уже идёт');
      console.log('[admin] запущен розыгрыш лотереи');
    },

    sendTest: (kind, username) => {
      emitTestEvent(emitEvent, kind, { username, lang: language(), prefix: config.prefix });
      console.log(`[admin] тестовый показ на оверлее: ${kind} (${username})`);
    },
  };
};
