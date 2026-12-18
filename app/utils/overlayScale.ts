// Базовая сетка всех оверлеев — 1920×1080 (16:9). При другом размере Browser Source в OBS
// (например, 2560×1440 / 2K) сцена масштабируется автоматически через CSS zoom, а буферы Phaser
// рендерятся в нативных физических пикселях — без растягивания растра и мыла.
export const OVERLAY_BASE_WIDTH = 1920;
export const OVERLAY_BASE_HEIGHT = 1080;

// Ограничение множителя буфера canvas: защищает память на 4K/Retina, для 2K (1.333×) и 4K (2×) хватает с запасом
export const MAX_CANVAS_RENDER_SCALE = 3;

const UNITY_EPSILON = 0.001;

/**
 * Коэффициент масштабирования сцены 1920×1080 под текущий размер окна OBS.
 * На 1920×1080 возвращает ровно 1, на 2560×1440 — 4/3 (~1.333333), на 3840×2160 — 2.
 */
export const computeOverlayScale = (viewportWidth: number, viewportHeight: number): number => {
  if (!Number.isFinite(viewportWidth) || !Number.isFinite(viewportHeight) || viewportWidth <= 0 || viewportHeight <= 0) {
    return 1;
  }
  const scale = Math.min(viewportWidth / OVERLAY_BASE_WIDTH, viewportHeight / OVERLAY_BASE_HEIGHT);
  return Math.abs(scale - 1) < UNITY_EPSILON ? 1 : scale;
};

export interface CanvasBackingSize {
  /** Ширина буфера <canvas> в физических пикселях */
  width: number;
  /** Высота буфера <canvas> в физических пикселях */
  height: number;
  /** Зум камеры Phaser, чтобы логические координаты 1920×1080 точно ложились в буфер */
  renderScale: number;
}

/**
 * Физический размер буфера <canvas> для Phaser и зум камеры.
 * При 1080p и dpr=1 оставляет логический размер 1-в-1; при 2K (scale=4/3) увеличивает буфер
 * в 1.333×, чтобы спрайты и тексты Phaser рисовались нативно в пикселях 2560×1440.
 */
export const computeCanvasBackingSize = (
  logicalWidth: number,
  logicalHeight: number,
  overlayScale: number,
  devicePixelRatio = 1,
): CanvasBackingSize => {
  const safeScale = Number.isFinite(overlayScale) && overlayScale > 0 ? overlayScale : 1;
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const raw = Math.min(Math.max(1, safeScale * safeDpr), MAX_CANVAS_RENDER_SCALE);
  const renderScale = Math.abs(raw - 1) < UNITY_EPSILON ? 1 : raw;

  return {
    width: Math.max(1, Math.round(logicalWidth * renderScale)),
    height: Math.max(1, Math.round(logicalHeight * renderScale)),
    renderScale,
  };
};
