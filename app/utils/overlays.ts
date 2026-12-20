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
];
