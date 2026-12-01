import { describe, expect, it } from 'vitest';
import { ADMIN_PALETTES } from '../../app/utils/adminPalettes';
import { ADMIN_PALETTE_IDS, isAdminPaletteId, toAdminPaletteId } from '../../shared/adminPalette';

describe('admin palette ids', () => {
  it('match the palettes the panel can draw, in the same order', () => {
    expect(ADMIN_PALETTES.map((palette) => palette.id)).toEqual([...ADMIN_PALETTE_IDS]);
  });

  it('accepts only known ids', () => {
    expect(isAdminPaletteId('violet')).toBe(true);
    expect(isAdminPaletteId('teal')).toBe(false);
    expect(isAdminPaletteId(42)).toBe(false);
  });

  it('maps removed palettes to their replacement and rejects garbage', () => {
    expect(toAdminPaletteId('emerald')).toBe('emerald');
    expect(toAdminPaletteId('teal')).toBe('emerald');
    expect(toAdminPaletteId('lime')).toBe('emerald');
    expect(toAdminPaletteId('toString')).toBeNull();
    expect(toAdminPaletteId('nope')).toBeNull();
    expect(toAdminPaletteId(null)).toBeNull();
  });
});
