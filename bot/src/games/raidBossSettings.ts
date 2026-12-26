// Настройки рейд-босса: переключатели из админки, id награды за баллы и модификатор лежат в SystemState
// (одна строка), поэтому переживают перезапуск бота и правятся без .env.
import { getRaidBossModifier, type RaidBossModifierId } from '../../../shared/raidBoss';
import { prisma } from '../core/db';

const STATE_ID = 1;

export type RaidBossSettings = {
  auto: boolean;
  timer: boolean;
  rewardId: string | null;
  // Начало стрима (ISO), для которого босс по таймеру уже вызван
  timerFor: string | null;
  // Ручной модификатор боя ('none' — обычный)
  modifier: RaidBossModifierId;
};

let cachedModifier: RaidBossModifierId = 'none';

export const getCachedRaidBossModifier = (): RaidBossModifierId => cachedModifier;

export const getRaidBossSettings = async (): Promise<RaidBossSettings> => {
  const row = await prisma.systemState.findUnique({ where: { id: STATE_ID } });
  const modifier = getRaidBossModifier(row?.raidBossModifier).id;
  cachedModifier = modifier;
  return {
    auto: row?.raidBossAuto ?? false,
    timer: row?.raidBossTimer ?? false,
    rewardId: row?.raidBossRewardId ?? null,
    timerFor: row?.raidBossTimerFor ?? null,
    modifier,
  };
};

export const saveRaidBossSettings = async (patch: Partial<RaidBossSettings>): Promise<void> => {
  const data = {
    ...(patch.auto === undefined ? {} : { raidBossAuto: patch.auto }),
    ...(patch.timer === undefined ? {} : { raidBossTimer: patch.timer }),
    ...(patch.rewardId === undefined ? {} : { raidBossRewardId: patch.rewardId }),
    ...(patch.timerFor === undefined ? {} : { raidBossTimerFor: patch.timerFor }),
    ...(patch.modifier === undefined ? {} : { raidBossModifier: patch.modifier === 'none' ? null : patch.modifier }),
  };
  await prisma.systemState.upsert({ where: { id: STATE_ID }, create: { id: STATE_ID, ...data }, update: data });
  if (patch.modifier !== undefined) cachedModifier = patch.modifier;
};
