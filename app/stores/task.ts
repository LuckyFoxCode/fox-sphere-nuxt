import { defineStore } from 'pinia';
import type { TaskPayload } from '#shared/events';
import type { OverlaySocket } from '~/plugins/socket.client';

// Текущая задача эфира (Focus / Task Chip). null — задача не задана.
export const useTaskStore = defineStore('task', () => {
  const task = ref<TaskPayload>(null);
  let updates = 0;

  const onUpdate = (next: TaskPayload) => {
    updates++;
    task.value = next;
  };

  const sync = (socket: OverlaySocket) => {
    const before = updates;
    socket.emit('stream:get-task', (current) => {
      if (updates === before) task.value = current;
    });
  };

  return { task, onUpdate, sync };
});
