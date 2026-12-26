import { defineStore } from 'pinia';
import type {
  RaidBossEndPayload,
  RaidBossFightPayload,
  RaidBossHitsPayload,
  RaidBossJoinPayload,
  RaidBossStartPayload,
  RaidBossSyncPayload,
} from '#shared/events';
import type { OverlaySocket } from '~/plugins/socket.client';
import { RAID_BOSS_CONFIG, type RaidBossModifierId } from '#shared/raidBoss';
import { playRaidBossHorn } from '~/utils/raidBossSound';

// Рейд-босс на оверлее: бот присылает бой по ходу (start, join, fight, hits, end), здесь он только
// хранится, а рисует его виджет. Удары не копятся в состоянии: пачка сразу уходит слушателю, иначе
// две пачки в один тик затёрли бы друг друга.
export type RaidBossFighter = { userId: string; displayName: string; heroId: string };
export type RaidBossPhase = 'idle' | 'joining' | 'fighting' | 'ended';

// Сколько итог висит на экране после конца боя (бот пишет в чат через END_SHOW_MS, чуть позже прячемся)
const END_HOLD_MS = RAID_BOSS_CONFIG.END_SHOW_MS + 3000;
const CANCELLED_HOLD_MS = 4000;

export const useRaidBossStore = defineStore('raidBoss', () => {
  const phase = ref<RaidBossPhase>('idle');
  const boss = ref<RaidBossStartPayload | null>(null);
  const fighters = ref<RaidBossFighter[]>([]);
  const count = ref(0);
  const maxHp = ref(0);
  const fightMs = ref<number>(RAID_BOSS_CONFIG.FIGHT_MS);
  const modifier = ref<RaidBossModifierId>('none');
  const smallSquad = ref(false);
  const tankAura = ref(0);
  const result = ref<RaidBossEndPayload | null>(null);
  // Когда пришёл start / fight: от них идут обратные отсчёты (часы бота и оверлея могут расходиться)
  const joinStartedAt = ref(0);
  const fightStartedAt = ref(0);
  // HP босса из снимка переподключения: виджет подхватывает его один раз при восстановлении боя
  const syncedBossHp = ref<number | null>(null);

  const hitListeners = new Set<(payload: RaidBossHitsPayload) => void>();
  const joinListeners = new Set<(fighter: RaidBossFighter) => void>();
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  const reset = () => {
    clearTimeout(hideTimer);
    phase.value = 'idle';
    boss.value = null;
    fighters.value = [];
    count.value = 0;
    maxHp.value = 0;
    modifier.value = 'none';
    smallSquad.value = false;
    tankAura.value = 0;
    result.value = null;
    syncedBossHp.value = null;
  };

  // Слушатели отдают функцию отписки: виджет вызывает её при размонтировании
  const onHits = (listener: (payload: RaidBossHitsPayload) => void): (() => void) => {
    hitListeners.add(listener);
    return () => hitListeners.delete(listener);
  };
  const onJoined = (listener: (fighter: RaidBossFighter) => void): (() => void) => {
    joinListeners.add(listener);
    return () => joinListeners.delete(listener);
  };

  const onStart = (payload: RaidBossStartPayload) => {
    reset();
    boss.value = payload;
    modifier.value = payload.modifier ?? 'none';
    smallSquad.value = false;
    tankAura.value = 0;
    phase.value = 'joining';
    joinStartedAt.value = Date.now();
    // Звук боевого горна при обычном появлении босса (не при Twitch Raid, у рейда свой алерт)
    if (payload.source.kind !== 'raid') {
      playRaidBossHorn();
    }
  };

  const onJoin = (payload: RaidBossJoinPayload) => {
    if (boss.value?.id !== payload.id || phase.value !== 'joining') return;
    if (fighters.value.some((f) => f.userId === payload.userId)) {
      count.value = payload.count;
      return;
    }
    const fighter = { userId: payload.userId, displayName: payload.displayName, heroId: payload.heroId };
    fighters.value.push(fighter);
    count.value = payload.count;
    for (const listener of joinListeners) listener(fighter);
  };

  const onFight = (payload: RaidBossFightPayload) => {
    if (boss.value?.id !== payload.id) return;
    phase.value = 'fighting';
    maxHp.value = payload.maxHp;
    syncedBossHp.value = null;
    fightMs.value = payload.fightMs;
    count.value = payload.count;
    modifier.value = payload.modifier ?? modifier.value;
    smallSquad.value = payload.smallSquad ?? false;
    tankAura.value = payload.tankAura ?? 0;
    fightStartedAt.value = Date.now();
  };

  const onHitsEvent = (payload: RaidBossHitsPayload) => {
    if (boss.value?.id !== payload.id || phase.value !== 'fighting') return;
    for (const listener of hitListeners) listener(payload);
  };

  const onEnd = (payload: RaidBossEndPayload) => {
    if (boss.value?.id !== payload.id) return;
    result.value = payload;
    phase.value = 'ended';
    clearTimeout(hideTimer);
    hideTimer = setTimeout(reset, payload.outcome === 'cancelled' ? CANCELLED_HOLD_MS : END_HOLD_MS);
  };

  const applySync = (snapshot: RaidBossSyncPayload) => {
    if (!snapshot) return;
    // Не затираем более свежее событие, если оно успело прийти пока ждали ответ
    if (boss.value && boss.value.id > snapshot.id) return;
    if (boss.value?.id === snapshot.id && phase.value === 'ended') return;
    clearTimeout(hideTimer);
    boss.value = {
      id: snapshot.id,
      boss: snapshot.boss,
      source: snapshot.source,
      joinMs: snapshot.joinMs,
      fightMs: snapshot.fightMs,
      lang: snapshot.lang,
      ...(snapshot.modifier ? { modifier: snapshot.modifier } : {}),
    };
    fighters.value = snapshot.fighters.map((f) => ({ ...f }));
    count.value = snapshot.count;
    maxHp.value = snapshot.maxHp;
    fightMs.value = snapshot.fightMs;
    modifier.value = snapshot.modifier ?? 'none';
    smallSquad.value = snapshot.smallSquad ?? false;
    tankAura.value = snapshot.tankAura ?? 0;
    result.value = null;
    if (snapshot.phase === 'fighting') {
      syncedBossHp.value = snapshot.bossHp;
      fightStartedAt.value = Date.now() - snapshot.elapsedMs;
      joinStartedAt.value = fightStartedAt.value - snapshot.joinMs;
      phase.value = 'fighting';
    } else {
      syncedBossHp.value = null;
      joinStartedAt.value = Date.now() - snapshot.elapsedMs;
      phase.value = 'joining';
    }
  };

  const sync = (socket: OverlaySocket) => {
    socket.emit('raid-boss:get-state', applySync);
  };

  return {
    phase,
    boss,
    fighters,
    count,
    maxHp,
    fightMs,
    modifier,
    smallSquad,
    tankAura,
    result,
    joinStartedAt,
    fightStartedAt,
    syncedBossHp,
    onStart,
    onJoin,
    onFight,
    onHits: onHitsEvent,
    onEnd,
    sync,
    subscribeHits: onHits,
    subscribeJoins: onJoined,
    reset,
  };
});
