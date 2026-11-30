// Босс «раз за стрим»: когда эфир идёт дольше TIMER_AFTER_MS, а за этот стрим босса ещё не вызывали, он выходит сам.
// Начало стрима берётся у Twitch и запоминается в SystemState, так что перезапуск бота второго босса не вызовет.
import type { ApiClient } from '@twurple/api';
import { RAID_BOSS_CONFIG } from '../../../shared/raidBoss';
import { config } from '../core/config';
import { startRaidBoss } from '../games/raidBoss';
import { getRaidBossSettings, saveRaidBossSettings } from '../games/raidBossSettings';

const CHECK_MS = 60_000;

export const startRaidBossTimer = (api: ApiClient): { stop: () => void } => {
  let busy = false;
  const check = async () => {
    if (busy) return;
    busy = true;
    try {
      const settings = await getRaidBossSettings();
      if (!settings.timer) return;
      const stream = await api.streams.getStreamByUserId(config.streamerId);
      if (!stream) return;
      const startedAt = stream.startDate.toISOString();
      if (settings.timerFor === startedAt) return;
      if (Date.now() - stream.startDate.getTime() < RAID_BOSS_CONFIG.TIMER_AFTER_MS) return;
      // Занят другой босс: попробуем на следующей проверке
      if (startRaidBoss({ source: { kind: 'timer', by: null } }).status !== 'started') return;
      await saveRaidBossSettings({ timerFor: startedAt });
      console.log(`[raid-boss] босс по таймеру: стрим идёт с ${startedAt}`);
    } catch (error) {
      console.error('[raid-boss] проверка таймера босса не удалась:', error);
    } finally {
      busy = false;
    }
  };
  const timer = setInterval(() => void check(), CHECK_MS);
  return { stop: () => clearInterval(timer) };
};
