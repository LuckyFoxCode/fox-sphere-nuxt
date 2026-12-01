// Босс «раз за стрим»: когда эфир идёт дольше TIMER_AFTER_MS, а за этот стрим босса ещё не вызывали, он выходит сам.
// Начало стрима берётся у Twitch и запоминается в SystemState, так что перезапуск бота второго босса не вызовет.
// Состояние отсчёта (выключен / ждёт эфира / идёт / вызван) видно в пульте и на оверлее: рассылается по сокету.
//
// Проверка в dev: RAID_BOSS_TIMER_TEST_MINUTES=1 - таймер работает без Twitch, «стрим» начинается в момент
// включения тумблера, босс выходит через указанное число минут. В prod переменная игнорируется.
import type { ApiClient } from '@twurple/api';
import { raidBossTimerStatus, RAID_BOSS_CONFIG, type RaidBossTimerStatus } from '../../../shared/raidBoss';
import { config } from '../core/config';
import { emitEvent } from '../core/socket';
import { startRaidBoss } from '../games/raidBoss';
import { getRaidBossSettings, saveRaidBossSettings } from '../games/raidBossSettings';

const CHECK_MS = 60_000;

const testMinutes = config.raidBossTimerTestMinutes;
const afterMs = testMinutes > 0 ? testMinutes * 60_000 : RAID_BOSS_CONFIG.TIMER_AFTER_MS;

// Что бот знает об эфире с последней проверки; пока таймер не запущен, available = false
let available = false;
let streamStartedAt: string | null = null;
let lastSent: string | undefined;
let requestCheck: (() => Promise<void>) | null = null;

export const getRaidBossTimerStatus = async (): Promise<RaidBossTimerStatus> => {
  const settings = await getRaidBossSettings();
  return raidBossTimerStatus({
    enabled: settings.timer,
    available,
    streamStartedAt,
    timerFor: settings.timerFor,
    afterMs,
  });
};

// Для шапки оверлея: есть что показывать, только пока идёт отсчёт
export const getRaidBossCountdown = async (): Promise<{ fireAt: number } | null> => {
  const status = await getRaidBossTimerStatus();
  return status.state === 'waiting' ? { fireAt: status.fireAt } : null;
};

const publish = async (): Promise<void> => {
  const countdown = await getRaidBossCountdown();
  const key = JSON.stringify(countdown);
  if (key === lastSent) return;
  lastSent = key;
  emitEvent('raid-boss:countdown', countdown);
};

// Админка переключила тумблер: не ждать минуту до следующей проверки
export const refreshRaidBossTimer = async (): Promise<void> => {
  if (requestCheck) await requestCheck();
  else await publish();
};

export const startRaidBossTimer = (api: ApiClient): { stop: () => void } => {
  let busy = false;
  let again = false;
  let wasEnabled = false;
  // dev-режим: начало «стрима» - момент включения тумблера
  let fakeStart: string | null = null;

  const readStreamStart = async (): Promise<string | null> => {
    if (testMinutes > 0) return fakeStart;
    const stream = await api.streams.getStreamByUserId(config.streamerId);
    return stream ? stream.startDate.toISOString() : null;
  };

  const check = async () => {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    try {
      const settings = await getRaidBossSettings();
      if (!settings.timer) {
        wasEnabled = false;
        fakeStart = null;
        return;
      }
      if (!wasEnabled) fakeStart = new Date().toISOString();
      wasEnabled = true;
      streamStartedAt = await readStreamStart();
      if (!streamStartedAt || settings.timerFor === streamStartedAt) return;
      if (Date.now() - Date.parse(streamStartedAt) < afterMs) return;
      // Занят другой босс: попробуем на следующей проверке
      if (startRaidBoss({ source: { kind: 'timer', by: null } }).status !== 'started') return;
      await saveRaidBossSettings({ timerFor: streamStartedAt });
      console.log(`[raid-boss] босс по таймеру: стрим идёт с ${streamStartedAt}`);
    } catch (error) {
      console.error('[raid-boss] проверка таймера босса не удалась:', error);
    } finally {
      busy = false;
      await publish().catch((error: unknown) => console.error('[raid-boss] отсчёт не разослан:', error));
      if (again) {
        again = false;
        void check();
      }
    }
  };

  available = true;
  requestCheck = check;
  void check();
  const timer = setInterval(() => void check(), CHECK_MS);
  return {
    stop: () => {
      clearInterval(timer);
      available = false;
      requestCheck = null;
    },
  };
};
