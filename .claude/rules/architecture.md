---
description: Целевая раскладка папок бота и общего кода, границы импортов. Читать перед созданием или переносом файлов в bot/ и shared/.
paths:
  - "bot/**"
  - "shared/**"
---

# Архитектура: куда класть файлы

Статус: **целевая раскладка, переезд идёт по шагам.** Уже в `core/`: `config`, `db`, `internal`, `socket`, `language`. Уже в `economy/`: `bank`, `exchange`, `viewers`, `xpBoost`, `watchStreak`, `leaderboard`, `achievements`, `vip`, `founder`, `heroes`. Уже в `games/`: `roulette`, `spinStage`, `fishing`, `pivo`, `lottery`, `tower`, `duel`, `raidBoss`, `raidBossSettings`. Уже в `twitch/`: `auth`, `eventsub`, `followers`, `badges`, `announcements`, `rewards`, `raidBossReward`, `botMessages`. Уже в `stream/`: `stream`, `streamTimer`, `raidBossTimer`, `music/`. Уже в `admin/`: `admin`. `main.ts` разобран: в нём остались запуск и сборка, обработчики лежат в `live/`. Новые файлы клади по этой схеме. Перенос между папками — отдельной правкой, после неё `pnpm --filter bot typecheck`.

## bot/src

```
bot/src/
  main.ts       только запуск и сборка частей
  live/         обработчики живого бота: chat (сообщения, стрик), alerts (EventSub), xp (после начисления XP)
  core/         config, db, internal, socket, language
  twitch/       auth, eventsub, followers, badges, announcements, rewards, raidBossReward, botMessages
  economy/      bank, exchange, viewers, xpBoost, watchStreak,
                leaderboard, achievements, vip, founder, heroes
  games/        roulette, spinStage, fishing, pivo, lottery, tower, duel, raidBoss, raidBossSettings
  stream/       stream, streamTimer, raidBossTimer, music/ (с reader.ps1)
  admin/        admin
  commands/     по одному файлу на команду + registry/index/types
```

## Границы импортов

- `core/` ни от чего вне `core/` внутри `bot/src` не зависит. Поэтому `botMessages` лежит в `twitch/`: он использует героев из `economy/`.
- Пути до корня проекта в файлах, которые считают их от `import.meta.url` (`core/db.ts`, `commands/text.ts`), при переносе пересчитывай вручную: автоматическая замена импортов их не видит.
- `live/` — склейка живого бота: может импортировать любую папку `bot/src`, а его импортирует только `main.ts`. Новую логику сюда не кладём: она живёт в `economy/`, `games/`, `twitch/`, `commands/`.
- `games/` импортирует только `core/`, `economy/` и `shared/`. **Игры не импортируют друг друга.** Нужен общий код — вынеси в `economy/` или `core/` (так `heroes` лежит в `economy/`, а не в `games/`: героев используют и башня, и сообщения бота).
- `economy/` импортирует только `core/` и `shared/`.
- `twitch/`, `stream/`, `admin/` и `commands/` могут использовать `core/`, `economy/`, `games/`; обратно — нет. `admin/` ещё вызывает `stream/` (таймер) и команду лотереи из `commands/`.
- Команда в `commands/` тонкая: разбирает аргументы и вызывает сервис из `games/` или `economy/`. Логики игры в ней быть не должно.
- Цены, кулдауны, веса и награды живут в `shared/` (бот и оверлей берут их оттуда), а не в файле команды.

## shared/

- `shared/` не импортирует ни `app/`, ни `bot/`, ни `server/`: он должен собираться и там, и там.
- Контракты Socket.io — `shared/events/`: `chat`, `alerts`, `cards` (профиль, магазин, лидерборд), `games`, `stream`, `socket` (карты событий), `guards` (проверки payload). Снаружи импортируется только `#shared/events`.
- Новое событие: тип payload в нужном файле темы, проверка в `guards`, строка в карте событий, потом код бота и оверлея.
- В `shared/` нет побочных эффектов и обращений к базе, только типы, константы и чистые функции.

## Что не делаем

- Не добавляем `Channel` / `channelId` и мультиканальность: проект на один канал.
- Не кладём новые файлы в корень `bot/src` и в корень `shared/`, если подходит папка.
- Не переносим файлы и не меняем импорты «заодно» с другой задачей: перенос — отдельная правка.
