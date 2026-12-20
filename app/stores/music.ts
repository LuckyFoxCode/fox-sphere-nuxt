import type { MusicStatePayload } from '#shared/events';
import type { OverlaySocket } from '~/plugins/socket.client';

const emptyState = (): MusicStatePayload => ({
  current: null,
  volume: 25,
  muted: false,
  queueCount: 0,
  pendingCount: 0,
  revision: 0,
});

export const useMusicStore = defineStore('music', () => {
  const state = ref<MusicStatePayload>(emptyState());

  const onUpdate = (payload: MusicStatePayload) => {
    state.value = payload;
  };

  const sync = (socket: OverlaySocket) => {
    socket.emit('music:get-state', (payload) => {
      if (payload) state.value = payload;
    });
  };

  return { state, onUpdate, sync };
});
