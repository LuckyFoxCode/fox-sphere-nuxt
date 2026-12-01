// Праздничная тема сайта: тот же переключатель, что у оверлея («События» в админке). null — тема не показывается,
// `light` — гирлянда, ёлочка, шапка на логотипе и плашка; `full` — ещё и снег.
export const useSiteChristmas = () => {
  const { active } = useSeasons();
  return computed(() => active('christmas'));
};
