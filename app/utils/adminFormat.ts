// Числа и даты в разделах админки.
const NUMBER = new Intl.NumberFormat('ru-RU');
const DATE = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });

export const formatNumber = (value: number): string => NUMBER.format(value);

// null — события ещё не было
export const formatDate = (iso: string | null): string => (iso ? DATE.format(new Date(iso)) : '—');

const TIME = new Intl.DateTimeFormat('ru-RU', { timeStyle: 'short' });
const DAY = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const DAY_YEAR = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

// Короткая дата для таблиц: «сегодня 19:53», «вчера 19:53», «15 нояб. 12:53»; год только для другого года
export const formatShortDate = (iso: string, now: Date = new Date()): string => {
  const date = new Date(iso);
  const time = TIME.format(date);
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days === 0) return `сегодня ${time}`;
  if (days === 1) return `вчера ${time}`;
  return `${(date.getFullYear() === now.getFullYear() ? DAY : DAY_YEAR).format(date)} ${time}`;
};
