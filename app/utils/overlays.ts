// Оверлеи для главной страницы. Новый виджет — новая запись в OVERLAYS.
export interface OverlayEntry {
  path: string;
  title: string;
  description: string;
  /** Рекомендуемый размер Browser Source в OBS */
  width: number;
  height: number;
}

export const OVERLAYS: readonly OverlayEntry[] = [
  {
    path: '/overlay/scene',
    title: 'Главная сцена',
    description:
      'Единый оверлей со всеми виджетами: сезонные украшения, полоса героев, верхняя шапка (таймер, отсчёт босса, буст XP, банк рулетки, уровень и XP стрима), плеер Fox Radio, чат, рулетка, лотерея, профиль, лидерборд, магазин героев, башня, рейд-босс и алерты.',
    width: 1920,
    height: 1080,
  },
  {
    path: '/overlay/starting',
    title: 'Сцена: Starting Soon',
    description:
      'Экран ожидания начала эфира в стиле Fox Glass: реальный таймер (или автоотсчёт через ?minutes=5), плеер музыки, живой чат, банк рулетки, сезонные украшения и живые герои.',
    width: 1920,
    height: 1080,
  },
  {
    path: '/overlay/brb',
    title: 'Сцена: Be Right Back',
    description:
      'Пауза в стиле Fox Glass: подсказки мини-игр чата, банк рулетки, таймер возврата (или автоотсчёт через ?minutes=5), музыка, живой чат, сезонные украшения и живые герои.',
    width: 1920,
    height: 1080,
  },
  {
    path: '/overlay/chatting',
    title: 'Сцена: Just Chatting',
    description:
      'Рамка для разговорного эфира с прозрачным вырезом 16:9 (источник камеры ставьте ниже в OBS), верхней шапкой, плеером музыки, Follow Goal, пилюлями героев и высоким чатом справа.',
    width: 1920,
    height: 1080,
  },
  {
    path: '/overlay/ending',
    title: 'Сцена: Stream Ending',
    description:
      'Завершение эфира: уровень стрима, банк рулетки, прогресс Follow Goal, топ-3 зрителей по уровню, outro-трек музыки и живые герои.',
    width: 1920,
    height: 1080,
  },
  {
    path: '/overlay/secrets',
    title: 'Сцена: Secrets (приватный режим)',
    description:
      'Заглушка, чтобы безопасно скрыть пароли, .env-файлы, ключи API и личные вкладки во время стрима. Чат, музыка, таймер и герои остаются живыми.',
    width: 1920,
    height: 1080,
  },
];
