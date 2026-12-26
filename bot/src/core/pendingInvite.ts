// Общее состояние открытых приглашений (!duel и !tower party) для координации между играми
// и компактного чипа ожидания ответа на оверлее. Живёт в core/, чтобы games/ не импортировали друг друга.
import type { PendingInvitePayload } from '../../../shared/events';
import { emitEvent } from './socket';

type Entry = NonNullable<PendingInvitePayload> & {
  fromTwitchId: string;
  toTwitchId: string;
};

let seq = 1;
const active: Entry[] = [];

const pruneExpired = (now = Date.now()): void => {
  for (let i = active.length - 1; i >= 0; i -= 1) {
    if (active[i]!.expiresAt <= now) active.splice(i, 1);
  }
};

export const isViewerInPendingInvite = (twitchId: string): boolean => {
  pruneExpired();
  return active.some((entry) => entry.fromTwitchId === twitchId || entry.toTwitchId === twitchId);
};

export const getActivePendingInvite = (): PendingInvitePayload => {
  pruneExpired();
  const last = active[active.length - 1];
  if (!last) return null;
  const { fromTwitchId: _from, toTwitchId: _to, ...payload } = last;
  return payload;
};

export const registerPendingInvite = (invite: {
  kind: 'duel' | 'tower-party';
  fromTwitchId: string;
  from: string;
  toTwitchId: string;
  to: string;
  durationMs: number;
  command: string;
  floor?: number;
}): number => {
  pruneExpired();
  const id = seq++;
  active.push({
    id,
    kind: invite.kind,
    fromTwitchId: invite.fromTwitchId,
    from: invite.from,
    toTwitchId: invite.toTwitchId,
    to: invite.to,
    expiresAt: Date.now() + invite.durationMs,
    durationMs: invite.durationMs,
    command: invite.command,
    ...(invite.floor !== undefined ? { floor: invite.floor } : {}),
  });
  emitEvent('invite:state', getActivePendingInvite());
  return id;
};

export const clearPendingInvite = (id: number): void => {
  const idx = active.findIndex((entry) => entry.id === id);
  if (idx !== -1) active.splice(idx, 1);
  emitEvent('invite:state', getActivePendingInvite());
};
