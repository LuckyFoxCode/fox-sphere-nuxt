# План Twitch Extension (Video Overlay)

Актуальная архитектура и пошаговый план встроенного магазина, управления героями и профиля зрителя прямо на Twitch — **в этом же репозитории** (`fox-sphere-nuxt`).

> **Зачем:** `!shop` на оверлее уже занимает несколько страниц, и с новыми героями карточка слишком шумная и долгая. Многие зрители не хотят уходить на внешний сайт, а встроенное расширение Twitch появляется у всех **автоматически** (устанавливать ничего не нужно).

---

## 1. Безопасность на стриме (когда переключать сцену на скрытую)

Разработка идёт в том числе на стриме, поэтому шаги с секретами явно отмечены маркером `⚠️ СКРЫТЬ СЦЕНУ`.

| Действие | На стриме | Что может засветиться |
|---|---|---|
| Правка кода (`extension/`, `shared/`, `server/`, `bot/`, `app/`) | ✅ Безопасно | Обычный код (не открывай `.env*`) |
| Работа с локальной `dev.db` и unit-тестами (с фейковым секретом) | ✅ Безопасно | Убедись, что не открыт `prod.db` |
| Вёрстка и проверка интерфейса в браузере с dev-моком | ✅ Безопасно | Не используй реальные JWT и боевые аккаунты |
| **Twitch Developer Console** (создание расширения, `Client ID`, `Extension Secret`, *Testing Accounts*, `Allowlist`) | ⚠️ **Скрыть сцену** | `Extension Secret`, `Client ID`, список тестовых аккаунтов |
| Правка **`.env.development` / `.env.production`** | ⚠️ **Скрыть сцену** | `TWITCH_EXT_SECRET`, `INTERNAL_SECRET`, `TWITCH_CLIENT_SECRET` и др. |
| **DevTools → Network** при реальном тесте на Twitch | ⚠️ **Скрыть сцену** | В заголовке `Authorization: Bearer ...` живой JWT зрителя |
| Настройка **туннеля / VM / SSH / Caddy / GitHub Secrets** | ⚠️ **Скрыть сцену** | IP сервера, URL туннеля, секреты окружения и деплоя |
| **Админка `/admin`** на боевом канале | ⚠️ Проверь заранее | Не открывай разделы с чужими личными данными |

---

## 2. Анализ текущего проекта: что готово и какие узкие места найдены

### Что уже готово

- **Workspace через pnpm:** в `pnpm-workspace.yaml` уже вынесен пакет `bot` — рядом добавим лёгкий пакет `extension/` (Vue 3 + Vite, чистая статика без Nuxt/SSR).
- **Общий код в `shared/`:** каталог героев ([`shared/heroes.ts`](../shared/heroes.ts)), цены, характеристики, эволюции, возвышение, пассивки, ачивки ([`shared/achievements.ts`](../shared/achievements.ts)).
- **Экономика героев:** [`bot/src/economy/heroes.ts`](../bot/src/economy/heroes.ts) уже реализует `buyHero`, `buyFruit`, `equipHero`, `setHeroSkin`, `ascendHero` (транзакции, проверка ролей, журнал `CoinHistory` и `activeCache`).
- **Внутренний канал сайт → бот:** [`bot/src/core/internal.ts`](../bot/src/core/internal.ts) уже защищён `INTERNAL_SECRET`.
- **HTTPS и Caddy:** в [`deploy/Caddyfile`](../deploy/Caddyfile) всё (кроме `/socket.io/*` и `/dev/*`) уже проксируется на Nuxt (`127.0.0.1:3000`), так что `/api/ext/*` получит прод-HTTPS автоматически.
- **Лимитер запросов:** [`shared/rateLimit.ts`](../shared/rateLimit.ts) можно переиспользовать для `/api/ext/*`.
- **Политика приватности:** страница `/privacy` уже есть на сайте (Twitch требует ссылку при публикации).
- **Обработка картинок:** `sharp` уже есть в `devDependencies`.

### Узкие места и пробелы, которые нужно учесть

1. **Авторизация расширения — не cookie, а Twitch JWT (`HS256`).**
   Расширение крутится в iframe на домене Twitch (`*.ext-twitch.tv`), cookie сайта (`fox_viewer_*`) туда не попадают.
   - Подпись JWT проверяем на сервере через встроенный `node:crypto` (`HS256`).
   - **Важно:** `TWITCH_EXT_SECRET` из Twitch Console приходит в **base64** — ключ HMAC нужно декодировать через `Buffer.from(secret, 'base64')`.
   - По умолчанию Twitch скрывает `twitchId` (шлёт только `opaque_user_id`). Гость **сразу видит витрину магазина**; для личных действий расширение вызывает `window.Twitch.ext.actions.requestIdShare()` («Поделиться ID»).
2. **CORS + `OPTIONS` preflight и rate-limit для `/api/ext/*`.**
   - Запросы с `*.ext-twitch.tv` (и `localhost` в dev) несут заголовки `Authorization` и `Content-Type: application/json`, поэтому браузер шлёт preflight `OPTIONS` — его нужно явно обрабатывать с проверкой origin (строго только для `/api/ext/*`, не трогая `/api/admin/*` и `/api/me/*`).
   - В [`server/middleware/rate-limit.ts`](../server/middleware/rate-limit.ts) сейчас ограничены только `/api/public/` и `/api/me/` — нужно добавить лимиты для `/api/ext/*` (для чтения — по IP, для мутаций — по `twitchId` после проверки JWT).
3. **Общий сервис действий героя (не дублировать чат-логику).**
   Сейчас в [`bot/src/commands/hero.ts`](../bot/src/commands/hero.ts) помимо вызовов [`bot/src/economy/heroes.ts`](../bot/src/economy/heroes.ts) живут side-эффекты:
   - `buyFruit`: `watchAchievements()`, `emitEvent('hero:level-up', ...)` и `emitEvent('hero:changed', ...)` (при смене стадии эволюции);
   - `equipHero` и `setHeroSkin`: `emitEvent('hero:changed', ...)`.
   - Все изменяющие действия выполняем **через [`bot/src/core/internal.ts`](../bot/src/core/internal.ts)**, вынеся эту обвязку в один общий сервис — тогда чат и расширение работают одинаково, `activeCache` обновляется сразу, а оверлей получает события мгновенно.
   - Не забыть расширить строгий union-тип `BotPath` в [`server/utils/bot-client.ts`](../server/utils/bot-client.ts).
4. **Данные каталога — с сервера, а не в бандл `.zip`.**
   Чтобы менять цены, открытых героев, пассивки и будущие титулы **на лету без пересборки `.zip` и повторного ревью**, `/api/ext/catalog` должен отдавать полный готовый каталог (с переводами подписей). Пакет `extension/` импортирует из `shared/` только TS-типы (`shared/extension.ts`) — не тянет в сборку `shared/heroes.ts` и весь `shared/siteText/`.
5. **Актуальность ролей (`sub` / `mod`) в БД.**
   `Viewer.isSubscriber` и `Viewer.isMod` обновляются при сообщении в чат (`ensureViewer`). Если зритель только что подписался и открыл расширение до первого сообщения, в БД ещё `false`. Для v1 оставляем проверку по БД + понятную подсказку в UI («если только что подписался — напиши любое сообщение в чат»), без лишних вызовов Helix на каждый клик.
6. **Размер и источник миниатюр для `.zip`.**
   `public/assets/heroes/` весит **34,47 МБ** (24 героя, 48 `idle.webp` с учётом `lv15`/`lv50`; `front.webp` есть только у 3 стартовых: `assassin`, `robber`, `thug`).
   - **Решение:** скрипт на `sharp` (`extension/scripts/generate-thumbs.mjs`) берёт **один кадр** (160–200 px, `.webp`, ~5–10 КБ):
     - для 3 стартовых (`assassin`, `robber`, `thug`) — из **`front.webp`**;
     - для остальных 21 героя и всех эволюций (`lv15`/`lv50`) — первый кадр **`idle.webp`**.
   - Исходники `_sprites-raw/` не трогаем и не раздаём. Итог — ~0,3–0,5 МБ на всех героев.
7. **Ограничения Twitch по `.zip` и ревью (2–7 дней).**
   - Внутри архива нет сторонних CDN, внешних шрифтов и инлайн `<script>` (единственный внешний скрипт — официальный `https://extension-files.twitch.tv/helper/v1/twitch-ext.min.js`).
   - Нет `eval()` / `new Function()`.
   - В *Local Test* и *Hosted Test* тестируем сразу без ревью; ревью нужно для релиза и для обновлений самой оболочки (HTML/JS/CSS).
8. **Мобильные зрители.**
   `Video Overlay` **не отображается в мобильном приложении Twitch** (для телефонов нужна отдельная `Mobile` view). Поэтому при выключении карточки `!shop` на оверлее команды в чате (`!buy`, `!use`, `!ascend`, `!shop`-подсказка) остаются рабочими.

---

## 3. Объём версий и аудит оверлея

Формат расширения: **`Video Overlay`**, название в каталоге Twitch: **`Fox Sphere`**.
- Свёрнуто: аккуратная кнопка сбоку плеера (стрим чистый).
- Открыто: широкое стеклянное окно **`Fox Glass`** (~50–65% ширины плеера, 2–3 колонки с настоящими миниатюрами героев, плавные переходы, локальные шрифты `Quicksand`/`Rubik`). Закрывается в один клик (крестик / клик мимо / повторный клик по кнопке).
- **`Panel` в *About* и `Mobile` view** в v1 не делаем — можно добавить позже в тот же пакет.
- На канале одновременно может быть включён только **один** *Video Overlay* — для своей экосистемы подходит идеально.

### Версия 1 (MVP → первое Twitch Review, БЕЗ миграции БД)

4 вкладки — минимальный путь до ревью без правок схемы Prisma и оверлея героев:

1. **Магазин (`Shop`)**
   - Сетка только открытых для продажи героев (с учётом `SystemState.releasedHeroes`), приходящих из `/api/ext/catalog`.
   - Фильтры по ролям (`tank`, `assassin`, `fighter`, `mage`, `ranger`) + поиск по имени.
   - Карточка: миниатюра `.webp`, название, роль, цена, базовые статы, статус («Куплен» / «Доступен» / «Не хватает N монет»).
   - Подтверждение покупки в один клик.
   - Блок **«Фрукт роста»** для активного героя (текущий уровень → следующий, цена, кнопка «Купить фрукт»).
   - Доступно **без `Share ID`** (гостевой просмотр витрины; при клике на действие запрашивает ID).
2. **Мои герои (`Heroes`)**
   - Список открытых у зрителя героев (+ сабские/модерские с пометкой, если роль истекла — прогресс сохранён).
   - Уровень, шкала XP, этаж Башни, кнопка **«Надеть»** (мгновенно шлёт `hero:changed` на стрим).
   - Выбор **скина эволюции** (`Lv 1` / `Lv 15` / `Lv 50` / `Авто`; закрытые показывают нужный уровень).
   - **Возвышение (`★` / `★★`)** для 6 базовых героев на `Lv 50` (цена и бонус).
3. **Профиль (`Profile`)**
   - Ник/аватарка, монеты, уровень, медаль ранга и шкала XP.
   - Короткая сводка: Башня (лучший этаж), дуэли (победы/серия), рейд-боссы, рулетка, стрик.
   - Переключатель языка (`ru` / `en` / `uk`), ссылка на полный сайт и `/privacy`.
   - Дружелюбное пустое состояние для тех, кто ещё не писал в чат (как в [`server/api/me/profile.get.ts`](../server/api/me/profile.get.ts)).
4. **Ачивки (`Achievements`)**
   - Витрина **всех 24 достижений** в сетке `8 × 3` без текста на плитках (живые SVG-оправы и сжатые 128×128 WebP для `pivo` и `watch-streak`, закрытые — приглушённые ч/б, полоска прогресса 2.5 px внизу плитки).
   - Фиксированная нижняя полоса деталей: название, категория, ступень/редкость, 5 точек редкости, прогресс-бар и счётчик (по умолчанию самая редкая открытая, обновляется по наведению и закрепляется по клику).

*(Вёрстка учитывает обычное окно, режим театра и фуллскрин, с внутренней прокруткой — окно `Video Overlay` не должно уезжать за край плеера или перекрывать контролы.)*

### Версия 1.1 (после первого ревью — косметика и кастомные титулы)

> **Осознанный компромисс:** вынос вкладки `Titles` в v1.1 ускоряет первое ревью и изолирует правки БД/оверлея. Добавление самой вкладки потом потребует одного повторного ревью `.zip` (как обновление). После этого все новые титулы, их тексты и градиенты будут приходить **с сервера без пересборки `.zip`**.

- **Кастомные титулы (единый слот в БД):**
  - вынести ранги 1–100 и спецзвания из [`app/utils/chat/rankTitles.ts`](../app/utils/chat/rankTitles.ts) в `shared/titles.ts` (в `rankTitles.ts` оставить реэкспорт — используется в `LevelBadge.vue`, `viewers.vue`, `achievements.vue`);
  - добавить `activeTitleId String?` в `Viewer` ([`prisma/schema.prisma`](../prisma/schema.prisma));
  - **правило показа:** если зритель выбрал кастомный титул, он **ставится вместо обычного ранга за уровень (1–100)** на полосе героев ([`ActiveHero.vue`](../app/components/hero/ActiveHero.vue)), в `!profile` ([`ProfileCard.vue`](../app/components/profile/ProfileCard.vue)), на `/u/<ник>` и `/me`;
  - `GAME MASTER` и `SYSTEM BOT` остаются жёстко закреплёнными за ролями стримера и бота;
  - событие `title:changed` (`shared/events/`) + поле в `chat:message` для мгновенного обновления над спрайтом;
  - стартовый набор: `Tower Conqueror` (`towerBest >= 100`), дуэльные титулы из [`shared/duel.ts`](../shared/duel.ts) и покупные за монеты (например, `Night Coder`, `Bug Hunter`);
  - продумать, как в `ProfileCard.vue` отображать уже существующие `towerConqueror` и `duel.title`, чтобы не было дублирования с выбранным слотом.

### Дальше (v2+)

- **Топы / Лидерборд** — компактная вкладка из публичного API.
- **Памятка по командам (`Help`)** — с кнопкой «Скопировать `!tower`».
- **История монет** — последние 20–30 операций во вкладке «Профиль».
- **Живой статус игр** — текущий рейд-босс / активная лотерея.
- **Panel в *About*** и **Mobile view**.
- **Дополнительная косметика** (рамки карточки, акценты ника).

**Специально не тащим в расширение:** админку (`/admin`), большие таблицы/графики за всё время, заказ и модерацию музыки.

### Аудит оверлея и чата после релиза v1

| Что | Сейчас | Что делаем после релиза v1 |
|---|---|---|
| **Виджет `shop` (`!shop`)** | Многостраничная карточка на оверлее ([`shared/widgets.ts`](../shared/widgets.ts)) | **Сначала выключаем тумблером** (для быстрого отката); в чате `!shop` → короткая подсказка на кнопку расширения + упоминание команд для телефона. Код удаляем позже, когда v1 обкатается |
| **Виджет `leaderboard`** + `Flex Leaderboard` | Топ-5 поверх эфира | Оставить до v2 |
| **Виджет `tips`** | Карточки раз в 15–20 мин | Сократить подсказки про `!buy`/`!use`/`!shop`, добавить редкую наводку на расширение |
| **Чат-команды `hero.ts`, `coins`, `spinstats`, `ticket`, `tickets`** | Длинные ответы в чате | **Оставить в коде** (нужны зрителям с телефонов до `Mobile` view), но не рекламировать активно |

**Остаются на оверлее:** `!profile` (карточка с героем, возвышением, ачивками и будущим титулом), игры с анимацией (`!spin`, `!fish`, `!pivo`, `!tower`, `!duel`, `!boss`, `!runlottery`), алерты и атмосфера (`Fox Radio`, `task`, `counter`, таймер, реакции, шапка, чат), короткие текстовые команды и модераторские команды.

---

## 4. Архитектура в репозитории

```mermaid
flowchart LR
  V["Зритель на Twitch"] --> E["Extension (Video Overlay)<br/>extension/ (Vue 3 + Vite)"]
  E -->|"HTTPS + Twitch JWT<br/>(CORS *.ext-twitch.tv + OPTIONS)"| N["Nuxt Server<br/>server/api/ext/*"]
  N -->|"Bearer INTERNAL_SECRET"| B["Bot Internal API<br/>bot/src/core/internal.ts"]
  B --> S["Общий сервис действий героя"]
  S --> D[("SQLite (Prisma)")]
  S -->|"Socket.io<br/>hero:changed / hero:level-up<br/>(v1.1: title:changed)"| O["Оверлей OBS"]
```

### Основные файлы (v1)

- **`shared/extension.ts`** — TS-типы запросов/ответов `/api/ext/*`, каталог героев, коды ошибок (для перевода на `ru`/`en`/`uk`).
- **`bot/src/economy/heroActions.ts`** *(или расширение `bot/src/economy/heroes.ts`)* — общая обвязка поверх `buyHero`/`buyFruit`/`equipHero`/`setHeroSkin`/`ascendHero`: вызов БД, `watchAchievements()`, `emitEvent('hero:level-up' | 'hero:changed')`. Переиспользуется и в [`bot/src/commands/hero.ts`](../bot/src/commands/hero.ts), и в [`bot/src/core/internal.ts`](../bot/src/core/internal.ts).
- **`bot/src/core/internal.ts`** — маршруты действий от имени зрителя.
- **`server/utils/bot-client.ts`** — расширить `BotPath`.
- **`server/utils/twitch-ext-auth.ts`** — проверка Twitch Extension JWT (`HS256`, `Buffer.from(TWITCH_EXT_SECRET, 'base64')` через `node:crypto`).
- **`server/middleware/ext-cors.ts`** (и правка [`server/middleware/rate-limit.ts`](../server/middleware/rate-limit.ts)) — CORS + `OPTIONS` preflight и лимиты строго для `/api/ext/*`.
- **`server/api/ext/*`** — `catalog.get.ts` (публичный каталог с учётом `releasedHeroes`), `me.get.ts`, `buy-hero.post.ts`, `buy-fruit.post.ts`, `use-hero.post.ts`, `use-skin.post.ts`, `ascend-hero.post.ts` (ответы собираем строго по списку полей).
- **`extension/`** (добавить в `pnpm-workspace.yaml`):
  - `package.json` (Vue 3, Vite, TypeScript)
  - `video_overlay.html`
  - `src/` — вкладки `Shop`, `Heroes`, `Profile`, клиент API с `Twitch.ext.onAuthorized` + dev-мок, локальные шрифты
  - `scripts/generate-thumbs.mjs` — миниатюры `.webp` (`front.webp` для `assassin`, `robber`, `thug`; `idle.webp` для остальных 21 героя и эволюций)
  - `scripts/pack-zip.mjs` — сборка `.zip` для Twitch Console

---

## 5. Пошаговый план (по вертикальным срезам)

### Срез 0 — Консоль Twitch и секреты *(✅ готово; делается ⚠️ при скрытой сцене)*
- [x] ⚠️ Открыть [Twitch Developer Console → Extensions](https://dev.twitch.tv/console/extensions) и создать расширение:
  - название: **`Fox Sphere`**;
  - тип: **`Video - Fullscreen`** (в новой терминологии консоли это и есть Video Overlay / `video_overlay.html`).
- [x] ⚠️ Скопировать `Extension Client ID` и `Extension Secret` (в `Extension Settings → Secret Keys`, base64 как есть) в локальный `.env.development` (`TWITCH_EXT_CLIENT_ID`, `TWITCH_EXT_SECRET`).
- [x] ⚠️ Аккаунт создателя добавляется в *Testing Account Allowlist* автоматически (при желании доп. аккаунты добавляются в `Manage → Access → Testing Account Allowlist`).
- [x] ✅ Добавить пустые ключи `TWITCH_EXT_CLIENT_ID=` и `TWITCH_EXT_SECRET=` в `.env.example` (без секретов — безопасно на стриме).

### Срез 1 — Бэкенд действий и авторизация `/api/ext/*` *(✅ готово; на стриме: ✅ безопасно)*
- [x] Вынести общий сервис действий героя (без дублирования с [`bot/src/commands/hero.ts`](../bot/src/commands/hero.ts), включая `hero:level-up`, `hero:changed` и `watchAchievements()`).
- [x] Добавить маршруты в [`bot/src/core/internal.ts`](../bot/src/core/internal.ts) и расширить `BotPath` в [`server/utils/bot-client.ts`](../server/utils/bot-client.ts).
- [x] Создать `shared/extension.ts` и `server/utils/twitch-ext-auth.ts` + покрыть unit-тестами (с фейковым base64-секретом).
- [x] Настроить CORS + `OPTIONS` preflight и rate-limit строго для `/api/ext/*` (мутации — по `twitchId`).
- [x] Реализовать `/api/ext/catalog`, `/api/ext/me` и action-эндпоинты (покупка героя, фрукт, надевание, скин, возвышение).
- [x] Проверить `pnpm test`, `pnpm typecheck`, `pnpm --filter bot typecheck`.

### Срез 2 — Ранний дымовой тест на Twitch *(✅ готово; настройка: ⚠️ СКРЫТЬ СЦЕНУ)*
> **Зачем до полной вёрстки:** поймать проблемы с `onAuthorized`, `requestIdShare()`, CORS/`OPTIONS`, CSP и HTTPS за один заход, пока UI ещё пустой.
- [x] ✅ Добавить `extension` в `pnpm-workspace.yaml` и собрать минимальный каркас `video_overlay.html` (кнопка → статус → `Share ID` → `/api/ext/catalog` → `/api/ext/me` → одно тестовое действие).
- [x] ⚠️ Прописать HTTPS-адрес бэкенда в `Allowlist for Fetch URLs` (временный HTTPS-туннель или тестовый стенд) и *Testing Base URI* для `Local Test` в Twitch Console.
- [x] ⚠️ Проверяя `DevTools → Network`, **держи сцену скрытой** (в заголовках будет реальный JWT).
- [x] Убедиться на живом Twitch: гость видит каталог → `Share ID` работает → `/api/ext/catalog` и `/api/ext/me` возвращают `200 OK` (смена героя через бот проверяется при включённом боте / на проде).

### Срез 3 — Миниатюры, UI v1 и отправка на Twitch Review *(вёрстка: ✅ безопасно)*
- [x] Написать `extension/scripts/generate-thumbs.mjs` (`front.webp` для `assassin`, `robber`, `thug`; первый кадр `idle.webp` для остальных 21 и эволюций; проверить итоговый размер < 0,5–1 МБ — 48 миниатюр, 248 КБ, уже в git).
- [x] Сверстать 3 вкладки (`Shop`, `Heroes`, `Profile`) в стиле `Fox Glass` с локальным dev-моком авторизации.
- [x] Написать `extension/scripts/pack-zip.mjs`, пройти чек-лист (раздел 6).

#### 3.1 — Рефакторинг компонентов *(без смены поведения)*
- [x] Разбить `extension/src/App.vue` (~871 строка) на:
  - `extension/src/composables/useExtension.ts` — авторизация Twitch Helper, dev-мок, загрузка `catalog`/`me`, 5 действий героев, локаль и тосты;
  - `extension/src/components/ExtHeader.vue` — шапка окна (бренд, монеты, язык, обновить, закрыть) и вкладки;
  - тонкий `extension/src/App.vue` (~200 строк) — кнопка-пилюля, окно, `Transition`, плашка гостя и тост.
- [x] Разбить `extension/src/components/ShopTab.vue` (~669 строк) на `ShopFruitBar.vue` (блок фрукта) и `ShopHeroCard.vue` (карточка героя).
- [x] Вынести общие стили и портрет (`HeroPortrait.vue` и/или общие классы в `extension/src/style.css`: `.portrait-ring`, `.hero-img`, `.confirm-row`, `.empty-state`, `.btn-icon`), убрать дубли между `ShopTab.vue` и `HeroesTab.vue`.
- [x] По желанию: вынести `MyHeroCard.vue` из `HeroesTab.vue`, разбить `extension/src/i18n.ts` на `i18n/{index,ru,en,uk}.ts` и сжать пустые заглушки пассивок в `extension/src/mock.ts` (+ пересчёт `xpToNext` / `passiveTier` после фрукта).
- [x] Не трогать (уже компактные и чистые): `api.ts`, `twitch.ts`, `StatBarGrid.vue`, `DevToolbar.vue`, `ExtIcon.vue`, `scripts/pack-zip.mjs`, `scripts/generate-thumbs.mjs`.

#### 3.2 — Полировка UI *(прогон `impeccable` в стиле Fox Glass из `docs/DESIGN.md`)*
- [x] Прогнать `impeccable` по UI-компонентам расширения (`ExtHeader.vue`, `ShopTab.vue`, `ShopFruitBar.vue`, `ShopHeroCard.vue`, `HeroesTab.vue`, `ProfileTab.vue`, `StatBarGrid.vue`, `style.css`).
- [x] Поправить уже замеченные мелочи:
  - убрать дубль `MAX LEVEL REACHED` в плашке «Фрукт роста» для героя Lv 50;
  - сделать просторнее ячейки статов (`HP`/`ATK`/`DEF`/`SPD`) в карточках магазина при трёхзначных числах;
  - выровнять нижний блок `Role Bonus Heroes`, чтобы бейджи (`SUB ONLY` + роль) не переносились на две строки;
  - решить по дублю переключателя языка (`RU`/`EN`/`UK`) и кнопки `Refresh` (сейчас есть и в шапке, и в подвале `ProfileTab.vue`).
- [x] Проверить в dev-моке (`pnpm --filter extension dev` → `http://localhost:8080/video_overlay.html?mock=1&open=1`) на обычном окне (`normal` 900×506), в режиме театра (`theatre` 1280×720) и во весь экран, в режимах `guest` / `viewer` / `newbie`.

#### 3.3 — Финальная сборка, Hosted Test и Twitch Review
- [ ] Прогнать `pnpm --filter extension typecheck`, `pnpm --filter extension build` и `pnpm --filter extension zip` (проверить, что review-чек-лист прошёл и `.zip` < 3 МБ).
- [ ] Загрузить `.zip` в **Hosted Test** и дать проверить модераторам / паре зрителей.
- [ ] ⚠️ Добавить `TWITCH_EXT_CLIENT_ID` и `TWITCH_EXT_SECRET` в продакшен `.env.production` и задеплоить сервер и бота на VM (не во время стрима!).
- [ ] ⚠️ Отправить `.zip` на **Twitch Review** (2–7 дней).

### Срез 4 — Релиз v1 и мягкая разгрузка оверлея
- [ ] ⚠️ Активировать `Fox Sphere` на канале (**Video Overlay**).
- [ ] Выключить виджет `shop` тумблером в админке (код не удалять сразу, чтобы остался мгновенный откат) и перевести ответ `!shop` в короткую подсказку про расширение + команды для телефона.
- [ ] По правилам `CLAUDE.md`: поднять `version` в `package.json`, добавить запись в `FEATURES` ([`shared/features.ts`](../shared/features.ts)) и заметку в [`shared/changelog.ts`](../shared/changelog.ts) на 3 языках.

### Срез 5 — v1.1: Кастомные титулы *(отдельный PR + обновление `.zip`)*
- [ ] Вынести ранги в `shared/titles.ts`, оставить реэкспорт в [`app/utils/chat/rankTitles.ts`](../app/utils/chat/rankTitles.ts).
- [ ] Добавить `activeTitleId String?` в `Viewer` ([`prisma/schema.prisma`](../prisma/schema.prisma)), прогнать `pnpm prisma:generate` и `pnpm db:push:dev`.
- [ ] Реализовать выбор титула в боте, `title:changed`, передачу в `chat:message`, `profile:show` и `PublicViewer`; отобразить в `ActiveHero.vue`, `ProfileCard.vue`, `/u/<ник>`, `/me` (выбранный титул заменяет ранг за уровень; `GAME MASTER` / `SYSTEM BOT` залочены).
- [ ] Покрыть `shared/titles.ts` тестами.
- [ ] Отдавать список/цвета/условия титулов с сервера, добавить 4-ю вкладку `Titles` в `extension/` (с живым предпросмотром) и отправить обновление `.zip` в Twitch Review.
- [ ] Поднять `version`, обновить `shared/features.ts` и `shared/changelog.ts` (3 языка).

---

## 6. Чек-лист перед отправкой `.zip` в Twitch Review

- [ ] В сборке нет сторонних CDN, внешних скриптов и шрифтов (кроме `https://extension-files.twitch.tv/helper/v1/twitch-ext.min.js`).
- [ ] Нет `eval()`, `new Function()` и инлайн `<script>` в HTML.
- [ ] Миниатюры упакованы локально (исходники `_sprites-raw/` не используются), `.zip` компактный (цель — до 2–3 МБ).
- [ ] В Twitch Console в Allowlist указан только наш HTTPS-домен (`SITE_ADDRESS`).
- [ ] Расширение корректно работает **до** нажатия «Поделиться ID» (показывает витрину магазина и понятную кнопку).
- [ ] Нет заглушек, битых картинок и ошибок в консоли браузера.
- [ ] В описании расширения есть рабочая ссылка на `/privacy`.
- [ ] Подготовлены иконки, название (`Fox Sphere`), описание и скриншоты для каталога Twitch.

---

## 7. Зафиксированные решения

- **Формат и название:** **`Video Overlay`**, название **`Fox Sphere`** (интерфейс внутри на `ru` / `en` / `uk`). `Panel` в *About* и `Mobile` — позже.
- **Состав v1 (первое ревью):** **4 вкладки** (`Shop`, `Heroes`, `Profile`, `Achievements`), без миграции БД.
- **Кастомные титулы (v1.1):** единый выбираемый слот; при выборе **заменяет** текущий ранг за уровень (1–100). `GAME MASTER` и `SYSTEM BOT` остаются залочены за ролями. Список, тексты и градиенты отдаёт сервер.
- **Миниатюры героев:** **`front.webp`** для 3 стартовых (`assassin`, `robber`, `thug`), первый кадр **`idle.webp`** для остальных 21 героя и всех эволюций (`lv15`/`lv50`).
- **Каталог героев и цены:** отдаёт `/api/ext/catalog` (правка без пересборки `.zip`).
- **Ранний дымовой тест:** проверяем `onAuthorized` + `Share ID` + CORS + HTTPS до полной вёрстки UI.
- **Оверлей `!shop`:** после релиза v1 сначала выключаем тумблером; команды в чате остаются для зрителей с телефонов.
- **Магазин на сайте (`/me`):** пока не делаем, фокус на расширении.
