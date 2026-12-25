// Переопределения открытых героев из админки. Без входа: нужно сайту /heroes и оверлею.
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store');
  return getHeroReleases();
});
