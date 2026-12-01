// Выбранный набор цветов админки. Источник правды — база (один выбор на все устройства); localStorage
// остаётся быстрой копией, чтобы страница не мигала цветом по умолчанию, пока идёт запрос.
import { toAdminPaletteId, type AdminPaletteId } from '#shared/adminPalette';
import { ADMIN_PALETTES } from '~/utils/adminPalettes';

const STORAGE_KEY = 'fox-admin-palette';
const DEFAULT_ID = ADMIN_PALETTES[0].id;

export const useAdminPalette = () => {
  const current = useState<AdminPaletteId>('admin-palette', () => {
    // Хранилище может быть недоступно (приватное окно): тогда набор по умолчанию
    try {
      return toAdminPaletteId(localStorage.getItem(STORAGE_KEY)) ?? DEFAULT_ID;
    } catch {
      return DEFAULT_ID;
    }
  });

  // Nuxt UI перекрашивает интерфейс на ходу, без пересборки
  const apply = () => {
    const { primary, neutral, secondary, info, success, warning } = ADMIN_PALETTES.find(
      (palette) => palette.id === current.value,
    )!;
    updateAppConfig({ ui: { colors: { primary, neutral, secondary, info, success, warning } } });
  };

  const remember = (id: AdminPaletteId) => {
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Копия в браузере необязательна
    }
  };

  // Набор из базы главнее локальной копии. Нет ответа или в базе пусто: остаётся то, что уже применено
  const load = async () => {
    try {
      const saved = toAdminPaletteId((await $fetch<{ palette: unknown }>('/api/admin/palette')).palette);
      if (!saved || saved === current.value) return;
      current.value = saved;
      remember(saved);
      apply();
    } catch {
      // Страницы админки сами скажут о потере связи; цвета подождут
    }
  };

  const choose = async (id: AdminPaletteId) => {
    current.value = id;
    apply();
    remember(id);
    try {
      await $fetch('/api/admin/palette', { method: 'POST', body: { palette: id } });
    } catch {
      useToast().add({
        title: 'Цвета применены только в этом браузере: сохранить в базу не вышло',
        color: 'warning',
        icon: 'i-lucide-triangle-alert',
      });
    }
  };

  // Для сайта зрителей: цвет только в этом браузере, в базу и в админский API не пишем
  const chooseLocal = (id: AdminPaletteId) => {
    current.value = id;
    apply();
    remember(id);
  };

  return { current, apply, load, choose, chooseLocal };
};
