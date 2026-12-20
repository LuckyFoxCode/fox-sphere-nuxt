import { defineStore } from 'pinia';

export type StageOwner = 'shop' | 'profile' | 'leaderboard' | 'roulette' | 'lottery' | 'tower';

export const STAGE_GAP_MS = 400;
const RAID_BOSS_QUIET_MS = 600;

export type StageRelease = (gapMs?: number) => void;
export type StageTask = (release: StageRelease) => void;

interface QueueEntry {
  owner: StageOwner;
  run: StageTask;
}

// Единая очередь крупных окон оверлея: в кадре всегда ровно одно окно из списка StageOwner.
// Живой рейд-босс идёт по реальному времени бота и не ждёт очереди: пока он активен, новые окна ждут.
export const useStageQueueStore = defineStore('stageQueue', () => {
  const activeOwner = ref<StageOwner | null>(null);
  const queue: QueueEntry[] = [];
  let coolingDown = false;
  let gapTimer: ReturnType<typeof setTimeout> | undefined;
  let quietTimer: ReturnType<typeof setTimeout> | undefined;

  const raidBoss = useRaidBossStore();
  const raidBossActive = computed(() => raidBoss.phase !== 'idle');

  const pump = () => {
    if (activeOwner.value !== null || coolingDown || raidBossActive.value) return;
    const next = queue.shift();
    if (!next) return;
    activeOwner.value = next.owner;

    let released = false;
    const release: StageRelease = (gapMs = STAGE_GAP_MS) => {
      if (released) return;
      released = true;
      activeOwner.value = null;
      if (gapMs <= 0) {
        pump();
        return;
      }
      coolingDown = true;
      clearTimeout(gapTimer);
      gapTimer = setTimeout(() => {
        coolingDown = false;
        pump();
      }, gapMs);
    };

    next.run(release);
  };

  watch(raidBossActive, (active) => {
    clearTimeout(quietTimer);
    if (active) return;
    quietTimer = setTimeout(pump, RAID_BOSS_QUIET_MS);
  });

  const request = (owner: StageOwner, run: StageTask) => {
    queue.push({ owner, run });
    pump();
  };

  return { activeOwner, raidBossActive, request };
});
