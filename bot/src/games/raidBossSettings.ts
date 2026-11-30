// Настройки рейд-босса: переключатели из админки и id награды за баллы лежат в SystemState (одна строка),
// поэтому переживают перезапуск бота и правятся без .env.
import { prisma } from '../core/db';

const STATE_ID = 1;

export type RaidBossSettings = {
  auto: boolean;
  timer: boolean;
  rewardId: string | null;
  // Начало стрима (ISO), для которого босс по таймеру уже вызван
  timerFor: string | null;
};

export const getRaidBossSettings = async (): Promise<RaidBossSettings> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID } });
  return {
    auto: row?.raidBossAuto ?? false,
    timer: row?.raidBossTimer ?? false,
    rewardId: row?.raidBossRewardId ?? null,
    timerFor: row?.raidBossTimerFor ?? null,
  };
};

export const saveRaidBossSettings = async (patch: Partial<RaidBossSettings>): Promise<void> => {
  const data = {
    ...(patch.auto === undefined ? {} : { raidBossAuto: patch.auto }),
    ...(patch.timer === undefined ? {} : { raidBossTimer: patch.timer }),
    ...(patch.rewardId === undefined ? {} : { raidBossRewardId: patch.rewardId }),
    ...(patch.timerFor === undefined ? {} : { raidBossTimerFor: patch.timerFor }),
  };
  await prisma.systemState.upsert({ where: { id: STATE_ID }, create: { id: STATE_ID, ...data }, update: data });
};
