import { describe, expect, it } from 'vitest';
import {
  MAX_CANVAS_RENDER_SCALE,
  OVERLAY_BASE_HEIGHT,
  OVERLAY_BASE_WIDTH,
  computeCanvasBackingSize,
  computeOverlayScale,
} from '~/utils/overlayScale';

describe('computeOverlayScale', () => {
  it('returns exactly 1 for 1920×1080', () => {
    expect(computeOverlayScale(OVERLAY_BASE_WIDTH, OVERLAY_BASE_HEIGHT)).toBe(1);
  });

  it('returns 4/3 for 2560×1440 (2K / QHD)', () => {
    expect(computeOverlayScale(2560, 1440)).toBeCloseTo(4 / 3, 6);
  });

  it('returns 2 for 3840×2160 (4K)', () => {
    expect(computeOverlayScale(3840, 2160)).toBe(2);
  });

  it('fits by the smaller dimension on non-16:9 viewports', () => {
    expect(computeOverlayScale(2560, 1080)).toBe(1);
    expect(computeOverlayScale(1280, 1080)).toBeCloseTo(1280 / 1920, 6);
  });

  it('falls back to 1 on invalid dimensions', () => {
    expect(computeOverlayScale(0, 1080)).toBe(1);
    expect(computeOverlayScale(1920, -10)).toBe(1);
    expect(computeOverlayScale(Number.NaN, 1080)).toBe(1);
  });
});

describe('computeCanvasBackingSize', () => {
  it('keeps logical size at 1080p with dpr=1', () => {
    expect(computeCanvasBackingSize(1920, 1080, 1, 1)).toEqual({
      width: 1920,
      height: 1080,
      renderScale: 1,
    });
  });

  it('scales canvas backing buffer to native 2560×1440 in 2K', () => {
    const result = computeCanvasBackingSize(1920, 1080, 2560 / 1920, 1);
    expect(result.width).toBe(2560);
    expect(result.height).toBe(1440);
    expect(result.renderScale).toBeCloseTo(4 / 3, 6);
  });

  it('scales arena canvases proportionally in 2K', () => {
    const tower = computeCanvasBackingSize(520, 182, 2560 / 1920, 1);
    expect(tower.width).toBe(693);
    expect(tower.height).toBe(243);
  });

  it('never shrinks backing buffer below 1× logical size', () => {
    expect(computeCanvasBackingSize(1920, 1080, 0.5, 1)).toEqual({
      width: 1920,
      height: 1080,
      renderScale: 1,
    });
  });

  it('caps renderScale at MAX_CANVAS_RENDER_SCALE on high-DPI 4K screens', () => {
    const result = computeCanvasBackingSize(1920, 1080, 2, 2);
    expect(result.renderScale).toBe(MAX_CANVAS_RENDER_SCALE);
    expect(result.width).toBe(1920 * MAX_CANVAS_RENDER_SCALE);
    expect(result.height).toBe(1080 * MAX_CANVAS_RENDER_SCALE);
  });
});
