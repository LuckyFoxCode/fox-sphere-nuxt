import {
  DEFAULT_HEADER_MODE,
  defaultWidgets,
  toHeaderMode,
  type HeaderMode,
  type WidgetId,
  type WidgetStates,
} from '#shared/widgets';

// Включённые виджеты и вид шапки общей сцены. Оверлей — браузер в OBS без доступа к боту, поэтому
// настройки перечитываются с сервера раз в POLL_MS; пока ответа нет, действует последнее известное состояние.
const POLL_MS = 4000;

export const useWidgets = () => {
  const states = useState<WidgetStates>('widgets', defaultWidgets);
  const headerMode = useState<HeaderMode>('header-mode', () => DEFAULT_HEADER_MODE);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let alive = false;

  const load = async () => {
    try {
      const [widgets, header] = await Promise.all([
        $fetch<WidgetStates>('/api/widgets'),
        $fetch<{ mode: HeaderMode }>('/api/header-mode'),
      ]);
      states.value = widgets;
      headerMode.value = toHeaderMode(header?.mode);
    } catch {
      // Сервер перезапускается: оставляем как есть
    }
    if (alive) timer = setTimeout(load, POLL_MS);
  };

  const start = () => {
    alive = true;
    void load();
  };
  const stop = () => {
    alive = false;
    clearTimeout(timer);
  };

  const on = (id: WidgetId): boolean => states.value[id];
  return { states, headerMode, on, start, stop };
};
