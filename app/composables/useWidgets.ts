import {
  defaultReactionSettings,
  parseReactionSettings,
  type ReactionSettings,
} from '#shared/reactions';
import {
  DEFAULT_FOLLOW_GOAL_MODE,
  DEFAULT_HEADER_MODE,
  DEFAULT_MUSIC_MODE,
  defaultWidgets,
  toFollowGoalMode,
  toHeaderMode,
  toMusicMode,
  type FollowGoalMode,
  type HeaderMode,
  type MusicMode,
  type WidgetId,
  type WidgetStates,
} from '#shared/widgets';

// Включённые виджеты и режимы отображения общей сцены. Оверлей — браузер в OBS без доступа к боту,
// поэтому настройки перечитываются с сервера раз в POLL_MS; пока ответа нет, действует последнее известное состояние.
const POLL_MS = 4000;

export const useWidgets = () => {
  const states = useState<WidgetStates>('widgets', defaultWidgets);
  const headerMode = useState<HeaderMode>('header-mode', () => DEFAULT_HEADER_MODE);
  const musicMode = useState<MusicMode>('music-mode', () => DEFAULT_MUSIC_MODE);
  const followGoalMode = useState<FollowGoalMode>('follow-goal-mode', () => DEFAULT_FOLLOW_GOAL_MODE);
  const reactionSettings = useState<ReactionSettings>('reaction-settings', defaultReactionSettings);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let alive = false;

  const load = async () => {
    try {
      const [widgets, header, music, followGoal, reactions] = await Promise.all([
        $fetch<WidgetStates>('/api/widgets'),
        $fetch<{ mode: HeaderMode }>('/api/header-mode'),
        $fetch<{ mode: MusicMode }>('/api/music-mode'),
        $fetch<{ mode: FollowGoalMode }>('/api/follow-goal-mode'),
        $fetch<ReactionSettings>('/api/reactions'),
      ]);
      states.value = widgets;
      headerMode.value = toHeaderMode(header?.mode);
      musicMode.value = toMusicMode(music?.mode);
      followGoalMode.value = toFollowGoalMode(followGoal?.mode);
      reactionSettings.value = parseReactionSettings(reactions);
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
  return { states, headerMode, musicMode, followGoalMode, reactionSettings, on, start, stop };
};
