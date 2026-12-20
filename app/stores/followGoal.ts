import { defineStore } from 'pinia';
import type { FollowGoalPayload } from '#shared/events';
import type { OverlaySocket } from '~/plugins/socket.client';

// Цель фолловеров из Twitch Creator Goals. null — активной цели нет или у токена нет права channel:read:goals.
export const useFollowGoalStore = defineStore('followGoal', () => {
  const goal = ref<FollowGoalPayload>(null);
  let updates = 0;

  const onUpdate = (next: FollowGoalPayload) => {
    updates++;
    goal.value = next;
  };

  const sync = (socket: OverlaySocket) => {
    const before = updates;
    socket.emit('twitch:get-follow-goal', (current) => {
      if (updates === before) goal.value = current;
    });
  };

  return { goal, onUpdate, sync };
});
