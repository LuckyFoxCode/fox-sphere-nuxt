# Fox Glass — handoff для переноса дизайна оверлея

> Временный документ передачи контекста в новую сессию. После завершения переноса и удаления прототипов этот файл можно удалить.

## 1. Где лежат живые прототипы (не удалять до завершения переноса!)

Все файлы уже лежат в рабочей папке проекта:

- **Основной оверлей (`?variant=hybrid` — утверждённый `Fox Glass`):**
  - Роут: `app/pages/dev/overlay-prototype.vue` (`/dev/overlay-prototype?variant=hybrid`)
  - Эталонный компонент: `app/components/dev/overlay-prototype/ProtoVariantHybrid.vue`
  - Остальные варианты для сравнения: `ProtoVariantBroadcast.vue`, `ProtoVariantArcade.vue`, `ProtoVariantLedger.vue`, `ProtoVariantMinimal.vue`, `ProtoVariantCurrent.vue`
  - Данные и обложка: `protoData.ts`, `ProtoAlbumArt.vue`
- **Полноэкранные сцены (`Fox Glass`, на следующий этап после главной сцены):**
  - Роут: `app/pages/dev/scenes-prototype.vue` (`/dev/scenes-prototype`)
  - Компоненты: `app/components/dev/scenes-prototype/` (`ProtoSceneBackdrop.vue`, `ProtoSceneStarting.vue`, `ProtoSceneBrb.vue`, `ProtoSceneEnding.vue`, `ProtoSceneChatting.vue`)
- **Общий переключатель прототипов:** `app/components/dev/PrototypeSwitcher.vue`

В новой сессии перед правками **открыть `ProtoVariantHybrid.vue` целиком** и сверяться с ним как с визуальным эталоном.

---

## 2. Утверждённые решения

1. **Одна единая тема `Fox Glass`** (без двух тем).
   - Поверхность стекла (основная): `rgba(14, 16, 23, 0.78–0.86)`
   - Поверхность строки чата: `rgba(14, 16, 23, 0.56–0.70)`
   - Тонкая кромка: `1px solid rgba(235, 204, 148, 0.24)` (приглушённая латунь/янтарь, **не ярче золота джекпота и сундука**)
   - Верхний внутренний блик: `inset 0 1px 0 rgba(255, 245, 224, 0.09)`
   - Тень: `0 12px 30px rgba(0, 0, 0, 0.48)`
   - Кольцо медальона уровня: фон `rgba(14, 16, 23, 0.94)`, рамка `1.5px solid rgba(226, 186, 114, 0.72)`
   - Полоса XP: `linear-gradient(to right, #c89646, #f0c775, #fae4b4)`
   - **Важно для OBS:** OBS Browser Source не размывает пиксели игры под собой, поэтому не полагаться на тяжёлый `backdrop-filter` для читаемости поверх прозрачности — держать контраст за счёт выверенной непрозрачности, кромки и тени.
2. **Верхняя шапка (`OverlayHeader.vue`)**:
   - Сохранить существующий переключатель `full / minimal` из админки.
   - В `full`: единая стеклянная лента (таймер, босс, буст, банк `!spin`) + справа вынесенный круглый медальон уровня (`LevelBadge`) поверх левого края XP-панели. Следить за зазором (`gap-7`) между банком и медальоном, чтобы круг не перекрывал текст `!spin`.
   - В `minimal`: та же тонкая полоска в стиле `Fox Glass` без овсяного контура.
3. **Плеер `Fox Radio` (`MusicWidget.vue`)**:
   - Компактный горизонтальный формат из `ProtoVariantHybrid.vue`: квадратная обложка слева, название/исполнитель/источник (`REQ` или время), тонкая полоса прогресса `2px` по нижнему краю.
4. **Чат (`ChatWidget.vue`, `ChatMessageItem.vue`)**:
   - Убрать тяжёлый общий контейнер `slate` и пёстрые градиентные рамки.
   - Каждое сообщение — отдельная воздушная полупрозрачная стеклянная строка.
   - **Обязательно сохранить:** уникальную медаль ранга (`RANK_BADGES`), титул ранга (`SCOUT`, `CHAMPION`, `GAME MASTER` и т. д.), цвет ника Twitch и чип роли (`BOT`, `MOD`, `VIP`, `SUB`, `STREAMER`).
   - Highlight: плотнее стекло + тонкий `ring-1 ring-amber-200/45`.
   - Проверить контраст **на ярком фоне** (как `?bg=bright-game` в прототипе).
5. **Плашки героев (`ActiveHero.vue`)**:
   - Компактная тёмная полупрозрачная пилюля (`bg-zinc-950/60`) с ником и титулом ранга; пузырь сообщения — стеклянная пилюля.
6. **Окна (перевести на `Fox Glass`)**:
   - `EventSticker.vue` и все алерты (исключение: `ChestAlert` — золото сундука оставляем ярче базовой латуни).
   - `ProfileCard.vue` (тёмная RPG-карточка вместо светлой «бумаги»).
   - `ShopWindow.vue` / `ShopHeroCard.vue`.
   - `LotteryScene.vue`.
   - `LeaderboardWidget.vue`, `TowerWidget.vue`, `RaidBossWidget.vue`.
7. **Рулетка за монеты (`RouletteCard.vue`) — НЕ ломать!**
   - Редкости, фольгу, вращающиеся лучи, искры, голографию джекпота и пыль для `empty` оставляем как есть.
   - В `RouletteWidget.vue` обновить только две обёртки `<StickerFrame>` (плашка «spins the wheel» и итог).
   - При необходимости слегка затемнить базовую поверхность idle/common карточек под обсидиан (`#141720`).
8. **Шрифты (утверждено на этапе 1):**
   - В прототипе временно грузились Google Fonts (`Plus Jakarta Sans`, `JetBrains Mono`).
   - В `Plus Jakarta Sans` нет кириллицы, поэтому для текста и чата оставлен локальный **`Rubik Variable`**, а для чисел, таймеров, счётчиков, `!spin` и времени подключён локальный **`@fontsource-variable/jetbrains-mono`** (`^5.3.1`, полная кириллица + украинские буквы + `tabular-nums`, без сети в OBS).
9. **Не смешивать с текущим этапом (отложено на потом):**
   - Полноэкранные непрозрачные сцены `/overlay/starting`, `/overlay/brb`, `/overlay/ending`, `/overlay/privacy` (для ввода секретов/паролей). Сцену `chatting` пока отложить (камеры нет).
   - Счётчики сессии стрима (`follows / subs / bits / raids`) — отдельной задачей после редизайна (для `Ending` и, возможно, одной полоски цели; на главной сцене не захламлять угол постоянными плашками `Last Follow / Last Sub / Last Bits`).

---

## 3. Порядок переноса (главная сцена и виджеты)

Ветка: `feat/fox-glass-overlay` (ответвлена от `dev`, с подтянутым PR #126 `musicMode`).

1. **[ГОТОВО] Этап 1 — Фундамент:** токены `Fox Glass` и `@layer components` в `app/assets/css/main.css`, `@fontsource-variable/jetbrains-mono`, оболочка `app/components/GlassFrame.vue`, раздел `0.1 Fox Glass` в `docs/DESIGN.md`.
2. **[ГОТОВО] Этап 2 — Основная сцена (`/overlay/scene`):** `OverlayHeader.vue` (`full` + `minimal` с вынесенным медальоном и звуком таймера в обоих режимах), `MusicWidget.vue` (`full` + `minimal` с полосой `2px`), `ChatWidget.vue` + `ChatMessageList.vue` + `ChatMessageItem.vue` (разнесённые ник и титул|роль, полоска роли `2px`, уникальные градиенты рангов), `EventSticker.vue`, `LevelUpCard.vue`, `HeroLevelUpCard.vue`, `AchievementCard.vue` (`ChestAlert.vue` не трогали), `ActiveHero.vue` (плотная табличка с рамкой роли и градиентом титула + диалоговый пузырь с хвостиком), `app/pages/overlay/scene.vue`.
3. **[ГОТОВО] Этап 3 — Окна:** `ProfileCard.vue`, `ShopWindow.vue` + `ShopHeroCard.vue`, `LotteryScene.vue` (+ `LotteryReel.vue`, `LotteryParticipants.vue`), `LeaderboardCard.vue`, `TowerWidget.vue` (+ `TowerHpBar.vue`, `TowerBonusChip.vue`), `RaidBossWidget.vue` (+ `RaidBossHpBar.vue`, `RaidBossResult.vue`), две обёртки `RouletteWidget.vue`.
4. **[ДАЛЬШЕ] Этап 4 — Проверка и уборка:**
   - `pnpm typecheck`, `pnpm --filter bot typecheck`, `pnpm test`, `pnpm build`.
   - Визуальный осмотр `/overlay/scene` и всех окон на 1080p/1440p, на тёмном и ярком фонах (и проверка без `backdrop-filter`).
   - Поднять `package.json` до **`0.23.0`**, добавить запись `0.23.0` в `shared/changelog.ts` (`ru`, `en`, `uk`) и при необходимости в `shared/features.ts`.
   - Удалить временные `/dev/overlay-prototype`, `/dev/scenes-prototype`, `PrototypeSwitcher.vue` и этот файл **только после подтверждения владельца** (до PR в `dev`).

## 4. Правила репозитория

- Прочитать `CLAUDE.md` перед правками.
- Не делать `git commit` и `git push` без явной просьбы владельца.
- Общение с владельцем — на русском; коммиты/PR (когда попросит) — на английском и без любых пометок об ИИ.
