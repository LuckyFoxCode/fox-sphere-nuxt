// Ссылки подвала сайта для страницы «Соцсети» в админке.
export default defineAdminHandler(async () => ({ links: await getSocials() }));
