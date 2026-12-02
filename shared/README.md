Общий код бота и Nuxt: контракты событий, формулы, константы игр, тексты. Не импортирует `app/`, `bot/`, `server/`; без побочных эффектов (правила — `.claude/rules/architecture.md`).

- `events/` — контракты Socket.io по темам (`chat`, `alerts`, `cards`, `games`, `stream`), карты событий (`socket.ts`), проверки payload (`guards.ts`) и эмуляторные `dev:*`. Импорт — `#shared/events`.
- `xp.ts`, `economy.ts`, `twitch.ts` — формула уровней, константы экономики, права Twitch.
- `roulette.ts`, `fishing.ts`, `pivo.ts`, `lottery.ts` — веса, призы, тайминги; бот и эмулятор берут их отсюда.
- `heroes.ts`, `tower.ts`, `towerBonus.ts`, `combat.ts`, `duel.ts`, `bosses.ts`, `raidBoss.ts`, `raidBossPhrases.ts` — герои, башня, дуэли, рейд-босс; `achievements.ts` + `achievements.json` — каталог ачивок.
- `i18n/` — все фразы бота в чате на `en` (по умолчанию), `uk` и `ru`; `BOT_LANG` — язык по умолчанию, выбор делается в админке.
- `siteLocale.ts`, `siteText/` — язык сайта для зрителей (`ru`, `en`, `uk`) и его тексты; новая строка добавляется сразу в три языка, тест сверяет ключи.
- `seasons.ts`, `newYear.ts`, `channelDates.ts` — сезонные темы оверлея и сайта и личные даты канала.
- `viewerSite.ts`, `seo.ts`, `rateLimit.ts`, `socials.ts` — сайт для зрителей: что отдаётся публично, robots и sitemap, лимит запросов, ссылки подвала.
- `admin.ts`, `adminPalette.ts`, `commands.ts`, `viewers.ts`, `economyStats.ts`, `settings.ts`, `widgets.ts`, `testEvents.ts` — админка и общие данные для неё.
- `features.ts` — список функций с ярлыками NEW и Beta (правила — `CLAUDE.md`, «Версии и ярлыки»).
