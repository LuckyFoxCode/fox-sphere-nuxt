import { campfireBehavior, pickCall, pickFollowers, randomTickMs, CAMPFIRE_QUIET_MS } from '#shared/campfire';
import { isHeroWarming, setCampfire, warmHero } from '~/utils/heroLane';

// Режиссёр костра. Следит за темой: пока рождественская тема включена, раз в 20-45 секунд решает, звать ли героев
// греться. Тишина в чате (минута и больше) — главный повод: один герой говорит зов в пузыре, пара других подтягивается.
// В полной теме зовут изредка и при живом чате. Сам спрайты не двигает: даёт команды сцене через мост heroLane.
export const useCampfire = () => {
  const heroes = useHeroesStore();
  const seasons = useSeasons();
  const intensity = computed(() => seasons.active('christmas'));

  let timer: ReturnType<typeof setTimeout> | undefined;
  let alive = false;

  const tick = () => {
    timer = undefined;
    const level = intensity.value;
    if (level) callToFire(level);
    if (alive) timer = setTimeout(tick, randomTickMs());
  };

  const callToFire = (level: NonNullable<typeof intensity.value>) => {
    const behavior = campfireBehavior(level);
    const quiet = Date.now() - heroes.lastMessageAt >= CAMPFIRE_QUIET_MS;
    if (quiet ? !behavior.gatherOnQuiet : !behavior.randomWarm || Math.random() >= behavior.activeChatChance) return;

    // Зовёт тот, кто сам ещё не греется; откликаются остальные свободные
    const free = heroes.list.filter((hero) => !isHeroWarming(hero.userId)).map((hero) => hero.userId);
    if (free.length === 0) return;
    const caller = free[Math.floor(Math.random() * free.length)]!;
    if (!warmHero(caller)) return;

    heroes.showMessage(caller, pickCall());
    for (const id of pickFollowers(free, caller, behavior.maxFollowers)) warmHero(id);
  };

  const start = () => {
    alive = true;
    timer = setTimeout(tick, randomTickMs());
  };
  const stop = () => {
    alive = false;
    clearTimeout(timer);
    setCampfire(false);
  };

  // Включение и выключение темы доходят до сцены сразу, а не на ближайшем тике
  watch(intensity, (level) => setCampfire(level !== null), { immediate: true });

  return { start, stop };
};
