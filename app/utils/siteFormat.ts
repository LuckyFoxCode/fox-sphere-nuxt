// Даты для сайта на языке зрителя. Админка этим не пользуется: у неё свои форматы в adminFormat.ts.
import { INTL_LOCALES, type SiteLocale } from '../../shared/siteLocale';

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const formatDateIn = (locale: SiteLocale, iso: string | null): string =>
  iso ? new Intl.DateTimeFormat(INTL_LOCALES[locale], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)) : '—';

// «сегодня 19:53», «вчера 19:53», «15 нояб. 12:53»; год только для другого года
export const formatShortDateIn = (
  locale: SiteLocale,
  iso: string,
  words: { today: string; yesterday: string },
  now: Date = new Date(),
): string => {
  const intl = INTL_LOCALES[locale];
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat(intl, { timeStyle: 'short' }).format(date);
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days === 0) return `${words.today} ${time}`;
  if (days === 1) return `${words.yesterday} ${time}`;
  const day = new Intl.DateTimeFormat(
    intl,
    date.getFullYear() === now.getFullYear()
      ? { day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' },
  ).format(date);
  return `${day} ${time}`;
};
