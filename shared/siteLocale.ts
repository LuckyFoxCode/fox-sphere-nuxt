// Язык сайта для зрителей: какие есть, какой выбрать по настройкам браузера, как склонять числа и подставлять значения.
export const SITE_LOCALES = ['ru', 'en', 'uk'] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

export const DEFAULT_LOCALE: SiteLocale = 'en';

// Названия на своём языке и короткие коды для переключателя
export const LOCALE_NAMES: Record<SiteLocale, { name: string; short: string }> = {
  ru: { name: 'Русский', short: 'RU' },
  en: { name: 'English', short: 'EN' },
  uk: { name: 'Українська', short: 'UK' },
};

export const isSiteLocale = (value: unknown): value is SiteLocale => SITE_LOCALES.some((locale) => locale === value);

// Что выбрал зритель, иначе первый из языков браузера, который мы знаем; не нашли — английский
export const pickLocale = (saved: string | null | undefined, browserLanguages: readonly string[]): SiteLocale => {
  if (isSiteLocale(saved)) return saved;
  for (const language of browserLanguages) {
    const short = language.toLowerCase().split('-')[0];
    if (isSiteLocale(short)) return short;
  }
  return DEFAULT_LOCALE;
};

// Форма слова для числа. Русский и украинский: [один, несколько (2–4), много]; английский: [один, другое]
export const plural = (locale: SiteLocale, count: number, forms: readonly string[]): string => {
  const [one = '', few = one, many = few] = forms;
  if (locale === 'en') return count === 1 ? one : few;
  const n = Math.abs(Math.trunc(count));
  const last = n % 10;
  const lastTwo = n % 100;
  if (last === 1 && lastTwo !== 11) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
};

// Подставляет значения в `{имя}`; незнакомое имя остаётся как есть
export const fill = (text: string, params: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? String(params[key]) : match));

// Тот же язык для чисел и дат (Intl)
export const INTL_LOCALES: Record<SiteLocale, string> = { ru: 'ru-RU', en: 'en-US', uk: 'uk-UA' };
