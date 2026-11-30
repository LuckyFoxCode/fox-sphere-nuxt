// Награда за баллы «Raid Boss»: бот сам создаёт её через API, потому что Twitch даёт менять статус
// активаций (подтвердить или вернуть баллы) только у наград, созданных тем же приложением.
import type { ApiClient } from '@twurple/api';
import { RAID_BOSS_CONFIG } from '../../../shared/raidBoss';
import { config } from '../core/config';
import { getRaidBossSettings, saveRaidBossSettings } from '../games/raidBossSettings';

export const RAID_BOSS_REWARD_TITLE = 'Raid Boss';

export class RewardError extends Error {}

export const createRaidBossReward = (api: ApiClient, ensureBroadcaster: () => Promise<boolean>) => {
  const withBroadcaster = async <T>(run: (ctx: Parameters<Parameters<ApiClient['asUser']>[1]>[0]) => Promise<T>): Promise<T> => {
    if (!(await ensureBroadcaster())) throw new RewardError('нет входа стримера: откройте /auth/twitch/broadcaster/login');
    return api.asUser(config.streamerId, run);
  };

  return {
    // Создаёт награду и запоминает её id. Если награда уже есть, второй раз не создаётся
    create: async (): Promise<string> => {
      const { rewardId } = await getRaidBossSettings();
      if (rewardId) throw new RewardError('награда уже создана');
      const reward = await withBroadcaster((ctx) =>
        ctx.channelPoints.createCustomReward(config.streamerId, {
          title: RAID_BOSS_REWARD_TITLE,
          cost: RAID_BOSS_CONFIG.POINTS_COST,
          prompt: `Summon a raid boss for the whole chat. Chat joins with ${config.prefix}boss. Points are refunded if fewer than ${RAID_BOSS_CONFIG.MIN_PARTICIPANTS} join.`,
          isEnabled: true,
          userInputRequired: false,
          // Только один босс за раз: пока он на арене, вторая активация вернёт баллы сама (startRaidBoss: busy)
        }),
      );
      await saveRaidBossSettings({ rewardId: reward.id });
      return reward.id;
    },

    remove: async (): Promise<void> => {
      const { rewardId } = await getRaidBossSettings();
      if (!rewardId) throw new RewardError('награды нет');
      // Если её уже удалили руками на Twitch, забываем id в любом случае
      await withBroadcaster((ctx) => ctx.channelPoints.deleteCustomReward(config.streamerId, rewardId)).catch((error: unknown) => {
        console.error('[raid-boss] награда на Twitch не удалена (возможно, её уже нет):', error);
      });
      await saveRaidBossSettings({ rewardId: null });
    },

    // Подтвердить активацию (баллы остаются потраченными) или вернуть баллы
    settle: async (rewardId: string, redemptionId: string, status: 'FULFILLED' | 'CANCELED'): Promise<void> => {
      await withBroadcaster((ctx) => ctx.channelPoints.updateRedemptionStatusByIds(config.streamerId, rewardId, [redemptionId], status));
      console.log(`[raid-boss] активация ${redemptionId}: ${status === 'FULFILLED' ? 'подтверждена' : 'баллы возвращены'}`);
    },
  };
};

export type RaidBossReward = ReturnType<typeof createRaidBossReward>;
