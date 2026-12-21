// Optional local auto-countdown for OBS scenes (e.g. /overlay/starting?minutes=5, /overlay/brb?minutes=5).
// Bot/admin `!timer` (useTimerStore) always takes priority when active.
export const parseSceneMinutes = (raw: unknown): number | null => {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 180) return null;
  return parsed;
};

export const useSceneCountdown = (minutes: MaybeRefOrGetter<number | null | undefined>) => {
  const timer = useTimerStore();
  const localSecondsLeft = ref(0);
  const localActive = ref(false);
  let endsAt = 0;
  let interval: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(interval);
    interval = undefined;
  };

  const tick = () => {
    const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    localSecondsLeft.value = left;
    if (left === 0) {
      localActive.value = false;
      stop();
    }
  };

  const startLocal = (mins: number | null | undefined) => {
    stop();
    if (!mins || mins <= 0) {
      localActive.value = false;
      localSecondsLeft.value = 0;
      return;
    }
    endsAt = Date.now() + Math.round(mins * 60_000);
    localActive.value = true;
    tick();
    if (localActive.value) interval = setInterval(tick, 1000);
  };

  onMounted(() => {
    startLocal(toValue(minutes));
  });

  watch(
    () => toValue(minutes),
    (next) => {
      if (import.meta.client) startLocal(next);
    },
  );

  onBeforeUnmount(stop);

  // Bot `!timer` always overrides local auto-countdown
  const isBotTimer = computed(() => Boolean(timer.timer));
  const hasTimer = computed(() => isBotTimer.value || localActive.value);
  const secondsLeft = computed(() => (isBotTimer.value ? timer.secondsLeft : localSecondsLeft.value));
  const paused = computed(() => isBotTimer.value && timer.paused);
  const title = computed(() => (isBotTimer.value ? timer.timer?.title || '' : ''));
  const color = computed(() => (isBotTimer.value ? timer.timer?.color : undefined));

  return { hasTimer, isBotTimer, secondsLeft, paused, title, color };
};
