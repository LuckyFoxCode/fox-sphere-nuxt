import type { ApiClient } from '@twurple/api';
import type { FollowGoalPayload } from '../../../shared/events';
import { pickFollowGoal, toFollowGoalState, type TwitchGoalLike } from '../../../shared/followers';
import { config } from '../core/config';
import { emitEvent } from '../core/socket';

// Страховочный опрос раз в 5 минут на случай пропущенного EventSub-события
const GOAL_SYNC_INTERVAL_MS = 5 * 60 * 1000;

const sameGoal = (a: FollowGoalPayload, b: FollowGoalPayload): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.description === b.description &&
    a.currentAmount === b.currentAmount &&
    a.targetAmount === b.targetAmount &&
    a.achieved === b.achieved
  );
};

// Цель фолловеров из Twitch Creator Goals (только чтение, нужно право channel:read:goals).
// Состояние держится в памяти и сразу уходит на оверлей по Socket.io при изменении.
export const createFollowGoalSync = (api: ApiClient, ensureBroadcaster: () => Promise<boolean>) => {
  let current: FollowGoalPayload = null;
  let timer: NodeJS.Timeout | undefined;
  let stopped = false;
  let warnedNoScope = false;

  const publish = (next: FollowGoalPayload) => {
    if (sameGoal(current, next)) return;
    current = next;
    emitEvent('twitch:follow-goal', next);
  };

  const refresh = async (): Promise<FollowGoalPayload> => {
    if (!(await ensureBroadcaster())) return current;
    try {
      const goals = await api.asUser(config.streamerId, (ctx) => ctx.goals.getGoals(config.streamerId));
      warnedNoScope = false;
      const next = pickFollowGoal(goals);
      publish(next);
      return next;
    } catch (error) {
      const status = (error as { statusCode?: number } | null)?.statusCode;
      if (status === 401 || status === 403) {
        if (!warnedNoScope) {
          console.warn(
            '[follow-goal] нет права channel:read:goals у токена стримера. Войдите заново через /auth/twitch/broadcaster/login',
          );
          warnedNoScope = true;
        }
        return current;
      }
      console.error('[follow-goal] не удалось прочитать цель фолловеров у Twitch:', error);
      return current;
    }
  };

  const handleGoalUpdate = (event: TwitchGoalLike) => {
    const next = toFollowGoalState(event);
    if (!next) return;
    publish(next);
  };

  const handleGoalEnd = (event: TwitchGoalLike & { isAchieved?: boolean }) => {
    if (event.type !== 'follower') return;
    // Если цель завершена не как «достигнута» — сразу скрываем, затем перепроверяем через Twitch API
    if (!event.isAchieved && current?.id === event.id) {
      publish(null);
    }
    void refresh();
  };

  const start = () => {
    void refresh();
    timer = setInterval(() => {
      if (!stopped) void refresh();
    }, GOAL_SYNC_INTERVAL_MS);
    timer.unref();
  };

  const stop = () => {
    stopped = true;
    clearInterval(timer);
    timer = undefined;
  };

  return {
    getCurrent: (): FollowGoalPayload => current,
    refresh,
    handleGoalUpdate,
    handleGoalEnd,
    start,
    stop,
  };
};
