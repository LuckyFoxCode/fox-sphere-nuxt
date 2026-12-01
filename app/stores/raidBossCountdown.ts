import { defineStore } from 'pinia';
import type { RaidBossCountdownPayload } from '#shared/events';
import type { OverlaySocket } from '~/plugins/socket.client';

// Отсчёт до босса «раз за стрим». null - показывать нечего. Остаток считается от абсолютного `fireAt`
// на каждом тике, как у буста: OBS троттлит таймеры свёрнутого окна.
export const useRaidBossCountdownStore = defineStore('raidBossCountdown', () => {
  const countdown = ref<RaidBossCountdownPayload>(null);
  const secondsLeft = ref(0);
  let interval: ReturnType<typeof setInterval> | undefined;
  let updates = 0;

  const tick = () => {
    if (!countdown.value) return;
    // Не уходим в минус: после нуля бот ещё до минуты ждёт очередную проверку, и чип показывает «скоро»
    secondsLeft.value = Math.max(0, Math.ceil((countdown.value.fireAt - Date.now()) / 1000));
  };

  const apply = (next: RaidBossCountdownPayload) => {
    clearInterval(interval);
    interval = undefined;
    countdown.value = next;
    secondsLeft.value = 0;
    if (!next) return;
    tick();
    interval = setInterval(tick, 1000);
  };

  const onUpdate = (next: RaidBossCountdownPayload) => {
    updates++;
    apply(next);
  };

  const sync = (socket: OverlaySocket) => {
    const before = updates;
    socket.emit('raid-boss:get-countdown', (current) => {
      if (updates === before) apply(current);
    });
  };

  return { countdown, secondsLeft, onUpdate, sync };
});
