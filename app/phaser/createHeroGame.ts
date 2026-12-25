import Phaser from 'phaser';
import type { SeasonIntensity } from '#shared/seasons';
import { OVERLAY_BASE_HEIGHT, OVERLAY_BASE_WIDTH, computeCanvasBackingSize } from '~/utils/overlayScale';
import { HeroScene } from './HeroScene';

// Прозрачный холст на всю сцену 1920×1080. Для OBS нужны оба условия: `transparent: true` у Phaser и
// прозрачный фон страницы (`useTransparentPage`). В 2K буфер canvas увеличивается под реальные пиксели
// окна OBS (2560×1440), чтобы спрайты героев оставались чёткими без растягивания растра.
export const createHeroGame = (
  parent: HTMLElement,
  overlayScale = 1,
  snowIntensity: SeasonIntensity | null = null,
): { game: Phaser.Game; scene: HeroScene } => {
  const { width, height, renderScale } = computeCanvasBackingSize(
    OVERLAY_BASE_WIDTH,
    OVERLAY_BASE_HEIGHT,
    overlayScale,
    window.devicePixelRatio || 1,
  );
  const scene = new HeroScene(renderScale, snowIntensity);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    disableContextMenu: true,
    input: { mouse: false, touch: false, keyboard: false, gamepad: false },
    scale: { mode: Phaser.Scale.NONE, width, height },
    scene: [scene],
  });
  return { game, scene };
};
