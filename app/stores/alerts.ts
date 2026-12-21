import { defineStore } from 'pinia';
import type {
  AddVipPayload,
  FishingChestPayload,
  FollowPayload,
  GoldenBeerPayload,
  LotteryTicketPayload,
  RaidPayload,
  BitsPayload,
  RewardRedeemPayload,
  SubPayload,
  AchievementUnlockedPayload,
  HeroLevelUpPayload,
  UserLevelUpPayload,
  WatchStreakPayload,
} from '#shared/events';
import type { AlertView } from '~/utils/alerts';

export type QueuedAlert = AlertView & { id: number };

// Пауза между алертами: стикер успевает уйти (140 мс) и на экране на миг пусто
const ALERT_GAP_MS = 400;
// Предел очереди на случай волны фолловов: самые старые выпадают
const ALERT_QUEUE_MAX = 50;
// Сколько сцена рулетки должна пустовать, прежде чем выйдет отложенный сундук: следующее
// вращение из очереди бота начинается почти сразу после предыдущего
const ROULETTE_QUIET_MS = 600;
// Короткое окно склейки ачивок одного зрителя: пачка событий из watchAchievements приходит за один тик
const ACHIEVEMENT_BATCH_WINDOW_MS = 300;

// Очередь алертов: показывается один, следующий ждёт, пока он уйдёт.
// Пока на сцене открыто любое окно из общей очереди (shop, profile, leaderboard, roulette, lottery, tower)
// или лотерея ждёт очереди (`lottery.claimed`), новые алерты ждут и выходят следом с паузой.
// Во время рейд-босса (~2 мин) срочные алерты продолжают идти: арена босса расположена заметно выше их зоны.
export const useAlertsStore = defineStore('alerts', () => {
  const current = ref<QueuedAlert | null>(null);

  const queue: AlertView[] = [];
  // busy: алерт на экране или идёт пауза после него
  let busy = false;
  let seq = 0;

  const stage = useStageQueueStore();
  const roulette = useRouletteStore();
  const lottery = useLotteryStore();
  const isHeld = (alert: AlertView) =>
    lottery.claimed || stage.activeOwner !== null || (alert.kind === 'chest' && roulette.busy);

  const showNext = () => {
    const index = queue.findIndex((alert) => !isHeld(alert));
    const next = index === -1 ? undefined : queue.splice(index, 1)[0];
    busy = next !== undefined;
    if (!next) return;
    current.value = { ...next, id: ++seq };
    setTimeout(() => {
      current.value = null;
      setTimeout(showNext, ALERT_GAP_MS);
    }, next.durationMs);
  };

  const push = (alert: AlertView) => {
    if (queue.length >= ALERT_QUEUE_MAX) queue.shift();
    queue.push(alert);
    if (!busy) showNext();
  };

  let quietTimer: ReturnType<typeof setTimeout> | undefined;
  watch(
    () => [stage.activeOwner, lottery.claimed, roulette.busy] as const,
    ([owner, claimed, spinning]) => {
      clearTimeout(quietTimer);
      if (owner !== null || claimed || spinning) return;
      // Алерты, накопленные за серию окон, выходят следом после паузы, а не в зазоре 400 мс между ними
      quietTimer = setTimeout(() => {
        if (!busy) showNext();
      }, ROULETTE_QUIET_MS);
    },
  );

  const onFollow = (payload: FollowPayload) => push(followAlert(payload));
  const onRaid = (payload: RaidPayload) => push(raidAlert(payload));
  const onRewardRedeem = (payload: RewardRedeemPayload) => push(rewardAlert(payload));
  const onSub = (payload: SubPayload) => push(subAlert(payload));
  const onBits = (payload: BitsPayload) => push(bitsAlert(payload));
  const onWatchStreak = (payload: WatchStreakPayload) => push(watchStreakAlert(payload));
  const onFishingChest = (payload: FishingChestPayload) => push(chestAlert(payload));
  const onGoldenBeer = (payload: GoldenBeerPayload) => push(goldenBeerAlert(payload));
  const onLevelUp = (payload: UserLevelUpPayload) => push(levelUpAlert(payload));
  const pendingAchievements = new Map<
    string,
    { items: AchievementUnlockedPayload[]; timer: ReturnType<typeof setTimeout> }
  >();

  const flushAchievements = (userId: string) => {
    const entry = pendingAchievements.get(userId);
    if (!entry) return;
    pendingAchievements.delete(userId);
    const existing = queue.find(
      (alert) => alert.kind === 'achievement' && alert.achievement?.userId === userId,
    );
    if (existing) {
      const merged = achievementAlert([...(existing.achievements ?? []), ...entry.items]);
      Object.assign(existing, merged);
      return;
    }
    push(achievementAlert(entry.items));
  };

  const onAchievement = (payload: AchievementUnlockedPayload) => {
    const existing = pendingAchievements.get(payload.userId);
    if (existing) {
      existing.items.push(payload);
      return;
    }
    // Если в очереди уже ждёт карточка ачивок этого зрителя — доклеиваем прямо туда
    const queued = queue.find(
      (alert) => alert.kind === 'achievement' && alert.achievement?.userId === payload.userId,
    );
    if (queued) {
      Object.assign(queued, achievementAlert([...(queued.achievements ?? []), payload]));
      return;
    }
    const timer = setTimeout(() => flushAchievements(payload.userId), ACHIEVEMENT_BATCH_WINDOW_MS);
    pendingAchievements.set(payload.userId, { items: [payload], timer });
  };
  const onHeroLevelUp = (payload: HeroLevelUpPayload) => push(heroLevelUpAlert(payload));

  const onAddVip = (payload: AddVipPayload) => push(addVipAlert(payload));
  const onLotteryTicket = (payload: LotteryTicketPayload) => push(lotteryTicketAlert(payload));

  return {
    current,
    onFollow,
    onRaid,
    onRewardRedeem,
    onSub,
    onBits,
    onWatchStreak,
    onFishingChest,
    onGoldenBeer,
    onLevelUp,
    onHeroLevelUp,
    onAchievement,
    onAddVip,
    onLotteryTicket,
  };
});
