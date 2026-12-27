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
import {
  addTrackToPlaylist,
  approveMusicRequest,
  clearMusicQueue,
  deleteMusicPlaylist,
  getMusicAdminSnapshot,
  getMusicSettings,
  handleTrackEnded,
  importYouTubePlaylist,
  pauseMusic,
  playMusic,
  playSpecificPlaylistTrack,
  rejectMusicRequest,
  removeBlacklistEntry,
  removeTrackFromPlaylist,
  saveMusicSettings,
  seekMusic,
  skipMusic,
  submitMusicRequest,
  syncYouTubePlaylist,
} from '../stream/music';
import { YouTubeError } from '../stream/youtube';
import { adjustTimer, getActiveTimer, pauseTimer, resumeTimer, startTimer, stopTimer } from '../stream/streamTimer';
import {
  addFocusTask,
  clearDoneFocusTasks,
  clearFocusTask,
  getFocusTask,
  moveFocusTask,
  removeFocusTask,
  toggleFocusTask,
} from '../stream/focusTask';
import {
  clearStreamCounter,
  getStreamCounter,
  resetStreamCounter,
  setStreamCounter,
  stepStreamCounter,
} from '../stream/streamCounter';
import { activateXpBoost, cancelXpBoost, getActiveXpBoost } from '../economy/xpBoost';
import { runExtHeroAction } from '../economy/heroActions';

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
  // Награда за баллы для заказа треков (Song Request)
  musicReward: {
    create: (title: string, cost: number) => Promise<string>;
    remove: (rewardId: string) => Promise<void>;
    setPaused: (rewardId: string, paused: boolean) => Promise<void>;
  };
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
      const [boost, timer, task, counter, tickets, winners, raidBoss, raidBossTimer] = await Promise.all([
        getActiveXpBoost(),
        getActiveTimer(),
        getFocusTask(),
        getStreamCounter(),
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
        task,
        counter,
        raidBoss: {
          active: isRaidBossActive(),
          auto: raidBoss.auto,
          timer: raidBoss.timer,
          timerStatus: raidBossTimer,
          rewardId: raidBoss.rewardId,
          rewardCost: RAID_BOSS_CONFIG.POINTS_COST,
          modifier: raidBoss.modifier,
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

    setTask: async (request) => {
      if (request.action === 'add') {
        const result = await addFocusTask(request.title);
        if (!result.ok) {
          throw new AdminError(409, result.reason === 'full' ? 'список задач заполнен (максимум 5)' : 'укажите текст задачи');
        }
        console.log(`[admin] задача добавлена: "${result.item.title}"`);
        return;
      }
      if (request.action === 'toggle') {
        if (!(await toggleFocusTask(request.id, request.done))) throw new AdminError(404, 'задача не найдена');
        return;
      }
      if (request.action === 'remove') {
        if (!(await removeFocusTask(request.id))) throw new AdminError(404, 'задача не найдена');
        return;
      }
      if (request.action === 'move') {
        if (!(await moveFocusTask(request.id, request.direction))) throw new AdminError(409, 'не удалось сдвинуть задачу');
        return;
      }
      if (request.action === 'clearDone') {
        await clearDoneFocusTasks();
        console.log('[admin] выполненные задачи убраны');
        return;
      }
      await clearFocusTask();
      console.log('[admin] список задач очищен');
    },

    setCounter: async (request) => {
      if (request.action === 'set') {
        const result = await setStreamCounter({ label: request.label, value: request.value });
        if (!result.ok) throw new AdminError(400, 'укажите подпись счётчика');
        console.log(`[admin] счётчик "${result.counter.label}": ${result.counter.value}`);
        return;
      }
      if (request.action === 'step') {
        const next = await stepStreamCounter(request.delta);
        console.log(`[admin] счётчик "${next.label}": ${next.value}`);
        return;
      }
      if (request.action === 'reset') {
        if (!(await resetStreamCounter())) throw new AdminError(409, 'счётчик сейчас скрыт');
        console.log('[admin] счётчик сброшен на 0');
        return;
      }
      await clearStreamCounter();
      console.log('[admin] счётчик скрыт');
    },

    setRaidBoss: async (request) => {
      if (request.action === 'start' || request.action === 'test') {
        const settings = await getRaidBossSettings();
        const result = startRaidBoss({
          source: { kind: 'admin', by: null },
          modifier: settings.modifier,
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
          ...(request.modifier === undefined ? {} : { modifier: request.modifier }),
        });
        console.log(
          `[admin] настройки рейд-босса: ${JSON.stringify({ auto: request.auto, timer: request.timer, modifier: request.modifier })}`,
        );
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

    getMusic: () => getMusicAdminSnapshot(),

    extHeroAction: (request) => runExtHeroAction(request),

    musicAction: async (body) => {
      const action = typeof body.action === 'string' ? body.action : '';
      try {
        switch (action) {
          case 'play':
            await playMusic();
            return { ok: true };
          case 'pause':
            await pauseMusic();
            return { ok: true };
          case 'skip':
            return { ok: true, ...(await skipMusic()) };
          case 'ended':
            if (typeof body.playId === 'string') await handleTrackEnded(body.playId);
            return { ok: true };
          case 'seek':
            if (typeof body.sec !== 'number' || !Number.isFinite(body.sec)) throw new AdminError(400, 'неверная позиция');
            await seekMusic(body.sec);
            return { ok: true };
          case 'settings':
            if (!body.patch || typeof body.patch !== 'object') throw new AdminError(400, 'нет настроек');
            await saveMusicSettings(body.patch as Record<string, unknown>);
            return { ok: true };
          case 'approve':
            if (typeof body.id !== 'number') throw new AdminError(400, 'неверный id заказа');
            await approveMusicRequest(body.id);
            return { ok: true };
          case 'reject': {
            if (typeof body.id !== 'number') throw new AdminError(400, 'неверный id заказа');
            const bl = body.blacklist === 'video' || body.blacklist === 'channel' ? body.blacklist : undefined;
            await rejectMusicRequest(body.id, bl);
            return { ok: true };
          }
          case 'clearQueue':
            return { ok: true, cleared: await clearMusicQueue(body.refund !== false) };
          case 'submit': {
            if (typeof body.input !== 'string') throw new AdminError(400, 'укажите ссылку или название трека');
            const name = await streamerName();
            const res = await submitMusicRequest({
              input: body.input,
              username: typeof body.username === 'string' && body.username.trim() ? body.username.trim() : name,
              bypassModeration: body.bypassModeration !== false,
            });
            if (!res.ok) throw new AdminError(400, res.message);
            return res;
          }
          case 'importPlaylist':
            if (typeof body.input !== 'string') throw new AdminError(400, 'укажите ссылку на плейлист');
            return { ok: true, ...(await importYouTubePlaylist(body.input)) };
          case 'syncPlaylist':
            if (typeof body.playlistId !== 'number') throw new AdminError(400, 'неверный id плейлиста');
            return { ok: true, ...(await syncYouTubePlaylist(body.playlistId)) };
          case 'deletePlaylist':
            if (typeof body.playlistId !== 'number') throw new AdminError(400, 'неверный id плейлиста');
            await deleteMusicPlaylist(body.playlistId);
            return { ok: true };
          case 'addTrack':
            if (typeof body.playlistId !== 'number' || typeof body.input !== 'string') {
              throw new AdminError(400, 'укажите плейлист и трек');
            }
            await addTrackToPlaylist(body.playlistId, body.input);
            return { ok: true };
          case 'removeTrack':
            if (typeof body.trackId !== 'number') throw new AdminError(400, 'неверный id трека');
            await removeTrackFromPlaylist(body.trackId);
            return { ok: true };
          case 'playTrack':
            if (typeof body.playlistId !== 'number' || typeof body.trackId !== 'number') {
              throw new AdminError(400, 'неверный трек');
            }
            await playSpecificPlaylistTrack(body.playlistId, body.trackId);
            return { ok: true };
          case 'removeBlacklist':
            if (typeof body.id !== 'number') throw new AdminError(400, 'неверный id записи ЧС');
            await removeBlacklistEntry(body.id);
            return { ok: true };
          case 'reward': {
            const bot = live();
            if (!bot) throw new AdminError(409, 'бот выключен (BOT_ENABLED): управлять наградой Twitch нельзя');
            const settings = await getMusicSettings();
            if (body.op === 'create') {
              if (settings.rewardId) throw new AdminError(409, 'награда уже создана');
              const title =
                typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 45) : settings.rewardTitle;
              const cost = typeof body.cost === 'number' && body.cost >= 1 ? Math.round(body.cost) : settings.rewardCost;
              const id = await bot.musicReward.create(title, cost);
              await saveMusicSettings({ rewardId: id, rewardTitle: title, rewardCost: cost, rewardPaused: false });
              return { ok: true, rewardId: id };
            }
            if (body.op === 'remove') {
              if (!settings.rewardId) throw new AdminError(409, 'награды нет');
              await bot.musicReward.remove(settings.rewardId);
              await saveMusicSettings({ rewardId: null, rewardPaused: false });
              return { ok: true };
            }
            if (body.op === 'pause' || body.op === 'resume') {
              if (!settings.rewardId) throw new AdminError(409, 'сначала создайте награду');
              const paused = body.op === 'pause';
              await bot.musicReward.setPaused(settings.rewardId, paused);
              await saveMusicSettings({ rewardPaused: paused });
              return { ok: true };
            }
            throw new AdminError(400, 'неверная операция с наградой');
          }
          default:
            throw new AdminError(400, 'неизвестное действие плеера');
        }
      } catch (error) {
        if (error instanceof AdminError) throw error;
        if (error instanceof YouTubeError) throw new AdminError(error.status, error.message);
        console.error('[admin] ошибка плеера:', error);
        throw new AdminError(502, error instanceof Error ? error.message : 'ошибка выполнения действия');
      }
    },
  };
};
