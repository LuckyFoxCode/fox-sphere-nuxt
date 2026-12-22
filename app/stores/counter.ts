import { defineStore } from 'pinia';
import type { CounterPayload } from '#shared/events';
import type { OverlaySocket } from '~/plugins/socket.client';

// Счётчик эфира (Stream Counter, widget:counter). null — счётчик скрыт.
export const useCounterStore = defineStore('counter', () => {
  const counter = ref<CounterPayload>(null);
  let updates = 0;

  const onUpdate = (next: CounterPayload) => {
    updates++;
    counter.value = next;
  };

  const sync = (socket: OverlaySocket) => {
    const before = updates;
    socket.emit('stream:get-counter', (current) => {
      if (updates === before) counter.value = current;
    });
  };

  return { counter, onUpdate, sync };
});
