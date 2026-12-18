import type { InjectionKey, Ref } from 'vue';

// Текущий масштаб сцены из OverlayStage (1 на 1080p, 4/3 на 2K). Phaser-виджеты читают его,
// чтобы рисовать свои <canvas> нативно в физических пикселях окна OBS.
const OVERLAY_SCALE_KEY: InjectionKey<Readonly<Ref<number>>> = Symbol('overlay-scale');

export const provideOverlayScale = (scale: Readonly<Ref<number>>): void => {
  provide(OVERLAY_SCALE_KEY, scale);
};

export const useOverlayScale = (): Readonly<Ref<number>> =>
  inject(OVERLAY_SCALE_KEY, readonly(ref(1)));
