// Выбор набора цветов админки хранится в базе (SystemState.adminPalette), чтобы был один на все устройства.
// Сами наборы и их цвета описаны в app/utils/adminPalettes.ts; здесь только список id для проверки на сервере.
export const ADMIN_PALETTE_IDS = ['amber', 'violet', 'pink', 'fuchsia', 'sky', 'emerald', 'indigo', 'graphite'] as const;

export type AdminPaletteId = (typeof ADMIN_PALETTE_IDS)[number];

// Наборы, которых больше нет: сохранённый выбор переходит на ближайший по смыслу
export const LEGACY_PALETTES: Record<string, AdminPaletteId> = { teal: 'emerald', lime: 'emerald' };

export const isAdminPaletteId = (value: unknown): value is AdminPaletteId =>
  typeof value === 'string' && (ADMIN_PALETTE_IDS as readonly string[]).includes(value);

// Из базы, браузера или тела запроса: известный id или null; старые имена заменяются на новые
export const toAdminPaletteId = (value: unknown): AdminPaletteId | null => {
  if (isAdminPaletteId(value)) return value;
  return typeof value === 'string' && Object.hasOwn(LEGACY_PALETTES, value) ? LEGACY_PALETTES[value]! : null;
};
