// Сколько дней до Нового года и какой он по счёту: для праздничной плашки на главной сайта.
const DAY_MS = 86_400_000;

// В январе Новый год уже наступил: `daysLeft` равен нулю, `year` — текущий. Иначе считаем дни до 1 января следующего года.
// Считаем по календарным датам в UTC, чтобы переход на летнее время не сдвигал счёт на день.
export const newYearInfo = (date: Date): { year: number; daysLeft: number } => {
  const year = date.getFullYear();
  if (date.getMonth() === 0) return { year, daysLeft: 0 };
  const today = Date.UTC(year, date.getMonth(), date.getDate());
  return { year: year + 1, daysLeft: Math.round((Date.UTC(year + 1, 0, 1) - today) / DAY_MS) };
};
