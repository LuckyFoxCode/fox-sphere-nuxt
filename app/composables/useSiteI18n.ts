// Язык сайта для зрителей: выбор запоминается в браузере, без выбора берётся язык браузера (ru, uk, иначе en).
// Словари лежат в shared/siteText/. Админка не переводится и этим не пользуется.
import {
  fill,
  INTL_LOCALES,
  pickLocale,
  plural,
  type SiteLocale,
} from '#shared/siteLocale';
import { en } from '#shared/siteText/en';
import { ru, type SiteText } from '#shared/siteText/ru';
import { uk } from '#shared/siteText/uk';

const TEXTS: Record<SiteLocale, SiteText> = { ru, en, uk };
const STORAGE_KEY = 'fox-locale';

const detect = (): SiteLocale => {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Хранилище закрыто: берём язык браузера
  }
  return pickLocale(saved, navigator.languages?.length ? navigator.languages : [navigator.language]);
};

export const useSiteI18n = () => {
  // Сайт рисуется только в браузере (ssr: false), поэтому язык можно определить сразу
  const locale = useState<SiteLocale>('site-locale', () => (import.meta.client ? detect() : 'en'));
  const t = computed(() => TEXTS[locale.value]);

  const setLocale = (value: SiteLocale) => {
    locale.value = value;
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Не запомнилось: язык действует до закрытия страницы
    }
  };

  const num = (value: number): string => new Intl.NumberFormat(INTL_LOCALES[locale.value]).format(value);
  const pluralize = (count: number, forms: readonly string[]): string => plural(locale.value, count, forms);

  return { locale, t, setLocale, fill, plural: pluralize, num };
};
