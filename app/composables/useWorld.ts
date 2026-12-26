import {
  defaultWorldSettings,
  resolveWorld,
  type ResolvedWorld,
  type WorldSettings,
} from '#shared/world';

// Базовый слой «Живой мир» (4 времени года + 4 плавные фазы суток).
// Оверлей перечитывает настройки с сервера раз в POLL_MS и сдвигает часы раз в CLOCK_MS,
// чтобы плавные переходы между фазами суток шли сами по себе на длинных стримах.
const POLL_MS = 4000;
const CLOCK_MS = 30_000;

export const useWorld = () => {
  const settings = useState<WorldSettings>('world-settings', defaultWorldSettings);
  const now = useState<number>('world-clock', () => Date.now());
  let pollTimer: ReturnType<typeof setTimeout> | undefined;
  let clockTimer: ReturnType<typeof setInterval> | undefined;
  let alive = false;

  const load = async () => {
    try {
      settings.value = await $fetch<WorldSettings>('/api/world');
    } catch {
      // Сервер перезапускается: оставляем последнее известное состояние
    }
    if (alive) pollTimer = setTimeout(load, POLL_MS);
  };

  const start = () => {
    if (alive) return;
    alive = true;
    now.value = Date.now();
    void load();
    clockTimer = setInterval(() => {
      now.value = Date.now();
    }, CLOCK_MS);
  };

  const stop = () => {
    alive = false;
    clearTimeout(pollTimer);
    clearInterval(clockTimer);
    pollTimer = undefined;
    clockTimer = undefined;
  };

  const resolved = computed<ResolvedWorld | null>(() => resolveWorld(settings.value, new Date(now.value)));
  const refresh = load;

  return { settings, resolved, start, stop, refresh };
};
