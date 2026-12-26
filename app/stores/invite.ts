import { defineStore } from 'pinia';
import type { PendingInvitePayload } from '#shared/events';
import type { OverlaySocket } from '~/plugins/socket.client';

// Активное приглашение, ожидающее ответа (!duel или !tower party):
// один компактный чип Fox Glass на 60 с; авто-скрывается по expiresAt.
export const useInviteStore = defineStore('invite', () => {
  const invite = ref<PendingInvitePayload>(null);
  let timer: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const onUpdate = (payload: PendingInvitePayload) => {
    clearTimer();
    if (!payload) {
      invite.value = null;
      return;
    }
    const leftMs = payload.expiresAt - Date.now();
    if (leftMs <= 0) {
      invite.value = null;
      return;
    }
    invite.value = payload;
    timer = setTimeout(() => {
      if (invite.value?.id === payload.id) invite.value = null;
      timer = null;
    }, leftMs + 50);
  };

  const sync = (socket: OverlaySocket) => {
    socket.emit('invite:get-state', (state) => onUpdate(state));
  };

  return { invite, onUpdate, sync };
});
