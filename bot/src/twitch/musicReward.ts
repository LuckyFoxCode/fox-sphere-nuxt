// Награда за баллы «Song Request»: бот сам создаёт её через API с полем ввода текста,
// чтобы иметь право ставить её на паузу и возвращать баллы (CANCELED) при отказе.
import type { ApiClient } from '@twurple/api';
import { config } from '../core/config';
import { RewardError } from './raidBossReward';

export const createMusicReward = (api: ApiClient, ensureBroadcaster: () => Promise<boolean>) => {
  const withBroadcaster = async <T>(run: (ctx: Parameters<Parameters<ApiClient['asUser']>[1]>[0]) => Promise<T>): Promise<T> => {
    if (!(await ensureBroadcaster())) throw new RewardError('нет входа стримера: откройте /auth/twitch/broadcaster/login');
    return api.asUser(config.streamerId, run);
  };

  return {
    create: async (title: string, cost: number): Promise<string> => {
      const reward = await withBroadcaster((ctx) =>
        ctx.channelPoints.createCustomReward(config.streamerId, {
          title,
          cost,
          prompt: 'Send a YouTube / YouTube Music link or song name. Points are refunded if rejected.',
          isEnabled: true,
          userInputRequired: true,
        }),
      );
      return reward.id;
    },

    remove: async (rewardId: string): Promise<void> => {
      await withBroadcaster((ctx) => ctx.channelPoints.deleteCustomReward(config.streamerId, rewardId)).catch((error: unknown) => {
        console.error('[music] награда на Twitch не удалена (возможно, её уже нет):', error);
      });
    },

    setPaused: async (rewardId: string, isPaused: boolean): Promise<void> => {
      await withBroadcaster((ctx) => ctx.channelPoints.updateCustomReward(config.streamerId, rewardId, { isPaused }));
    },

    settle: async (rewardId: string, redemptionId: string, status: 'FULFILLED' | 'CANCELED'): Promise<void> => {
      await withBroadcaster((ctx) =>
        ctx.channelPoints.updateRedemptionStatusByIds(config.streamerId, rewardId, [redemptionId], status),
      );
      console.log(`[music] активация ${redemptionId}: ${status === 'FULFILLED' ? 'подтверждена' : 'баллы возвращены'}`);
    },
  };
};

export type MusicReward = ReturnType<typeof createMusicReward>;
