# Деплой на VM (Oracle Cloud), без Docker

Схема: на VM два сервиса systemd (`fox-sphere-web` — Nuxt на :3000, `fox-sphere-bot` — бот и Socket.io на :3002) и Caddy перед ними. Caddy сам выдаёт https-сертификат. Наружу открыты только порты 80 и 443. База — один файл `data/prod.db` на диске VM.

Сборка делается в GitHub Actions (на VM с 1 ГБ памяти `nuxt build` не пройдёт), на сервер уходят готовые файлы (`.github/workflows/deploy.yml`, запуск вручную). Одним запуском workflow собирает проект, заливает `.output`, `bot`, `shared`, `prisma`, `scripts` через `rsync`, ставит зависимости, генерирует клиент Prisma, **применяет схему (`pnpm db:push:prod`, без `--accept-data-loss`: если потребуется удалить данные, деплой остановится)** и перезапускает оба сервиса.

Во время стрима деплой не запускать: бот на пару секунд пропадает из чата.

## Один раз: подготовка

### 1. Имя для сайта (https)
Twitch принимает адрес входа только с https, а с голым IP его не получить. Нужно любое имя, указывающее на IP VM:
1. Зайти на https://www.duckdns.org, войти через GitHub/Google.
2. Создать имя (например `luckyfox`) и указать IP VM. Получится `luckyfox.duckdns.org`.

### 2. Порты в Oracle
В консоли Oracle: VM → Virtual Cloud Network → Security List → Add Ingress Rules: источник `0.0.0.0/0`, TCP, порты 80 и 443. На самой Ubuntu из образа Oracle ещё свой фильтр iptables, и в нём правило REJECT стоит раньше ваших. Правила для 80 и 443 надо вставить **перед** REJECT, иначе порты останутся закрытыми (`Connection timed out`):

```bash
sudo iptables -L INPUT -n --line-numbers      # найти номер строки с REJECT (обычно 5)
sudo iptables -I INPUT 5 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo iptables -I INPUT 5 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo apt-get install -y iptables-persistent && sudo netfilter-persistent save
sudo iptables -L INPUT -n --line-numbers      # 80 и 443 должны быть выше REJECT
```

### 3. Остановить старый стек (не удалять)
Порт 80 занимает контейнер Caddy старого проекта. Остановить, но не удалять, чтобы был откат:

```bash
cd ~/foxsphere && docker compose stop
cd ~/foxsphere && docker compose -f docker-compose.admin.yml stop   # если админка старого проекта запущена
```

Удалять старый стек (`docker compose down`, тома, образы) только после того, как новый бот отработал на стриме и вы довольны.

### 4. Установить программы на VM
```bash
sudo apt-get update && sudo apt-get install -y curl rsync sqlite3 debian-keyring debian-archive-keyring apt-transport-https gpg
# Node 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs
sudo corepack enable
# Caddy (официальный репозиторий, https://caddyserver.com/docs/install#debian-ubuntu-raspbian)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update && sudo apt-get install -y caddy
```

Если у VM 1 ГБ памяти, добавить swap (установке пакетов не хватит памяти):

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 5. Папка проекта и настройки
```bash
mkdir -p ~/fox-sphere-nuxt/data && cd ~/fox-sphere-nuxt
nano .env.production     # содержимое ниже
chmod 600 .env.production
```

`.env.production` на VM. Значения Twitch и секреты такие же, как в prod-папке на вашем компьютере; меняются только адреса:

```
NITRO_PORT=3000
DATABASE_URL=file:./data/prod.db
BOT_ENABLED=true
COMMAND_PREFIX=!
OVERLAY_URL=https://ВАШЕ-ИМЯ.duckdns.org
NUXT_PUBLIC_SOCKET_URL=https://ВАШЕ-ИМЯ.duckdns.org
TWITCH_BOT_REDIRECT_URI=https://ВАШЕ-ИМЯ.duckdns.org/auth/twitch/callback
SITE_URL=https://ВАШЕ-ИМЯ.duckdns.org
SOCKET_PORT=3002
TWITCH_CHANNEL_NAME=...
TWITCH_USER_ID=...
TWITCH_BOT_ID=
TWITCH_CLIENT_ID=...
TWITCH_CLIENT_SECRET=...
INTERNAL_SECRET=...
ADMIN_SESSION_SECRET=...
```

Правила файла: без кавычек и без комментариев в конце строки (systemd читает его как есть). `NUXT_PUBLIC_SOCKET_URL` обязателен: без него оверлей полез бы на порт 3002 напрямую, а он закрыт. `SITE_URL` нужен, если адрес сайта не `https://fox-sphere.duckdns.org` (значение по умолчанию в `shared/seo.ts`): по нему ссылку на сайт отдаёт команда `!site`, а `robots.txt` и `sitemap.xml` строятся при запросе. Теги превью ссылок (`og:image`) вшиваются при сборке, а CI собирает проект с шаблоном `.env.example`, поэтому для другого домена поправьте значение по умолчанию в `shared/seo.ts`. Остальные необязательные переменные берите из `.env.example`, если они у вас были в prod-папке.

### 6. Сервисы и Caddy
```bash
# с вашего компьютера или из клона репозитория на VM: файлы лежат в deploy/
sudo cp deploy/systemd/fox-sphere-web.service deploy/systemd/fox-sphere-bot.service deploy/systemd/fox-sphere-backup.service deploy/systemd/fox-sphere-backup.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable fox-sphere-web fox-sphere-bot
sudo systemctl enable --now fox-sphere-backup.timer

sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
# в /etc/caddy/Caddyfile заменить {$SITE_ADDRESS} на ВАШЕ-ИМЯ.duckdns.org
sudo nano /etc/caddy/Caddyfile
sudo systemctl restart caddy
```

Если у пользователя VM не `ubuntu` или папка другая, поправьте `User=` и пути в обоих `.service` до копирования.

### 7. Секреты GitHub
В репозитории `fox-sphere-nuxt`: Settings → Secrets and variables → Actions → New repository secret. Три секрета, как в старом проекте:
- `SSH_HOST`: IP VM.
- `SSH_USER`: пользователь (обычно `ubuntu`).
- `SSH_KEY`: приватный ключ, которым вы заходите на VM (весь файл, вместе со строками BEGIN/END).

Нужен passwordless `sudo` у этого пользователя (в образах Oracle так по умолчанию).

### 8. Twitch
В консоли Twitch в приложении добавить Redirect URL `https://ВАШЕ-ИМЯ.duckdns.org/auth/twitch/callback` (байт в байт, как в `TWITCH_BOT_REDIRECT_URI`). Старые адреса можно оставить.

## Перенос базы один в один

Бот в prod-папке на вашем компьютере и бот на VM должны быть включены не одновременно, иначе в чате двойные ответы.

1. Остановить бота в prod-папке (когда вы не на стриме).
2. Сделать целостную копию (она учитывает WAL): в админке Настройки → резервные копии, или в папке prod: `sqlite3 data/prod.db "VACUUM INTO 'data/transfer.db'"`.
3. Посчитать контрольную сумму копии (PowerShell): `Get-FileHash data\transfer.db -Algorithm SHA256`.
4. Скопировать на VM: `scp data\transfer.db ubuntu@IP:~/fox-sphere-nuxt/data/prod.db`
5. На VM: `sha256sum ~/fox-sphere-nuxt/data/prod.db`. Суммы должны совпасть; если нет, повторить копирование.
6. Оригинал на компьютере не удалять, пока не проверите работу.

После копирования базы, **до запуска бота**, достройте схему: боевая база может быть старее кода (иначе в логе `no such column`):

```bash
cd ~/fox-sphere-nuxt && corepack pnpm db:push:prod
```
Команда ничего не удаляет: если для синхронизации потребуется удалить данные, она остановится.

## Первый деплой и проверка

1. GitHub → Actions → Deploy → Run workflow.
2. Открыть `https://ВАШЕ-ИМЯ.duckdns.org/admin/login`, войти через Twitch.
3. Проверить `!` в чате, `/overlay/scene`, таймер, рулетку.
4. В OBS заменить адреса источников: `http://localhost:3000/overlay/...` → `https://ВАШЕ-ИМЯ.duckdns.org/overlay/...`.

Логи: `journalctl -u fox-sphere-bot -f` и `journalctl -u fox-sphere-web -f`.

## Эксплуатация

```bash
sudo systemctl restart fox-sphere-bot fox-sphere-web   # перезапуск (бот на пару секунд пропадает из чата)
sudo systemctl status fox-sphere-bot fox-sphere-web --no-pager
journalctl -u fox-sphere-bot -f                        # логи бота (выход: Ctrl+C)
journalctl -u fox-sphere-web -f                        # логи сайта
sudo journalctl -u caddy -n 30 --no-pager              # логи Caddy и сертификата
```

- **Обновление кода:** слить изменения в `main` (из `dev` через PR), затем Actions → Deploy → Run workflow. Не во время стрима. Workflow сам применяет схему базы, отдельно `db:push:prod` на VM запускать не нужно.
- **Резервная копия базы:**
  - Автоматически: `scripts/backup-db.sh` запускается ежедневно в 04:00 через `fox-sphere-backup.timer` (и перед каждым деплоем с меткой `pre-deploy`). Копия делается через `VACUUM INTO` с проверкой `PRAGMA integrity_check` и правами `600`, называется `prod.backup-<дата>.db` и видна в админке («Настройки» → «Резервные копии»). По умолчанию хранятся копии за 14 дней, но не меньше 7 самых свежих (`BACKUP_KEEP_DAYS` / `BACKUP_MIN_KEEP`).
  - Включить на уже работающей VM (один раз): скопировать `deploy/systemd/fox-sphere-backup.{service,timer}` в `/etc/systemd/system/`, выполнить `sudo systemctl daemon-reload && sudo systemctl enable --now fox-sphere-backup.timer`. Проверить руками: `sudo systemctl start fox-sphere-backup.service && journalctl -u fox-sphere-backup -n 20`.
  - Внешняя копия (вне VM): настроить `rclone` (например, Cloudflare R2 / Google Drive / S3) и добавить `BACKUP_REMOTE=<remote>:<bucket>` в `.env.production` — тогда `scripts/backup-db.sh` сам отправит туда каждую копию. Вручную скачать на компьютер: `scp -i $HOME\.ssh\foxsphere_oracle ubuntu@IP:~/fox-sphere-nuxt/data/prod.db .`.
- **Бот выключить:** `BOT_ENABLED=false` в `~/fox-sphere-nuxt/.env.production`, затем `sudo systemctl restart fox-sphere-bot`.
- **Ключ деплоя:** секрет `SSH_KEY` в GitHub должен быть ключом **без парольной фразы**. На Windows `ssh-keygen ... -N '""'` создаёт ключ с фразой из двух кавычек; делайте `ssh-keygen -t ed25519 -f ключ` и жмите Enter на вопросах о фразе.
- **Что в деплое не меняется:** `data/` и `.env.production` на сервере. Музыкальный виджет на VM выключен (читает Windows-плеер): юнит бота задаёт `MUSIC_ENABLED=false`, а в сцене виджет «Сейчас играет» по умолчанию выключен.
- **Сайт для зрителей** (`/`, `/commands`, `/games`, `/heroes`, `/economy`, `/viewers`, `/u/<ник>`, `/me`) открыт всем и живёт на том же сервисе `fox-sphere-web`. Вход зрителя идёт через тот же Redirect URL, отдельного не нужно. Публичные запросы режутся по IP (`server/middleware/rate-limit.ts`), настоящий адрес Caddy передаёт в `X-Forwarded-For`.
- **Обновление зависимостей:** Dependabot раз в неделю открывает PR в `dev`; в прод они попадают только обычным путём (`dev` → `main` → ручной Deploy).

## Безопасность

- Наружу видны только 80 и 443. Порт сокета 3002 слушает только `127.0.0.1`, Caddy пропускает к нему лишь `/socket.io/*`. Внутренний API админки (`/internal/*`) наружу не отдаётся.
- `/admin` и `/api/admin/*` закрыты входом через Twitch; пускают только `ADMIN_TWITCH_USER_ID` (или `TWITCH_USER_ID`). Cookie админки получает флаг `secure`, когда `OVERLAY_URL` начинается с `https://`.
- В `prod.db` лежат токены Twitch: файл не отдавать через веб, делать копии в закрытое место. `.env.production` с правами `600`.
- `/dev/*` закрыт в Caddy.
- Если секрет где-то засветился: новый Client Secret в консоли Twitch и новые `INTERNAL_SECRET` / `ADMIN_SESSION_SECRET`.

## Откат

Новый бот выключить (`sudo systemctl stop fox-sphere-bot fox-sphere-web`), старый стек поднять (`docker compose up -d` в `~/foxsphere`), в prod-папке на компьютере продолжить с исходной `prod.db`.
