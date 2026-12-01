// Личные даты канала: показываются как праздники (окно дат и режим задаются в админке «События»).
// Менять даты только здесь: сайт и оверлей берут их отсюда.
export const AFFILIATE_SINCE = { year: 2026, month: 1, day: 12 } as const;
export const BIRTHDAY = { month: 10, day: 18 } as const;

// Сколько полных лет партнёрке к январю этого года; в год получения (0) годовщины ещё нет
export const affiliateYears = (date: Date): number => Math.max(0, date.getFullYear() - AFFILIATE_SINCE.year);

/** Сколько лет показывать на плашке: не меньше одного, чтобы тему можно было включить и посмотреть до первой годовщины */
export const affiliateYearsShown = (date: Date): number => Math.max(1, affiliateYears(date));
