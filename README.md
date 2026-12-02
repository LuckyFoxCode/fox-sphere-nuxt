# fox-sphere-nuxt

A personal Twitch bot, OBS overlays and a public website for the `luckyfoxcode` channel. One channel, no multi-tenant setup, no Docker. Runs on Windows and Mac; production runs on a Linux VM without Docker.

The bot reads chat and EventSub events, keeps a small economy in SQLite, and pushes everything to browser-source overlays over Socket.io. The same Nuxt app serves a website for viewers and the admin panel.

## Features

- **Overlay for OBS** in a "graphite stickers" style: chat, stream header with XP and level, alerts, hero lane, profile card, shop, timer, tower and raid boss arenas, now-playing. One combined scene (`/overlay/scene`) with widgets you switch on and off in the admin panel.
- **Alerts**: follow, raid, channel point rewards, subs, gifts, bits, level-ups, unlocked achievements.
- **Economy**: coins and XP for viewers, levels, watch streaks, achievements, roles (VIP, founder).
- **Games**: roulette with a shared jackpot, fishing, beer (`!pivo`), VIP lottery, the hero tower (`!tower`), duels between viewers and against the bot (`!duel`), and a shared raid boss (`!boss`).
- **Heroes**: viewers collect, equip and level up heroes that walk along the bottom of the screen and fight in the tower, duels and boss fights.
- **Stream tools**: XP boost, timer, announcements and shoutouts.
- **Seasonal themes**: Christmas, Valentine's Day, the channel's affiliate anniversary and the streamer's birthday decorate the overlay scene and the site; each theme is off, automatic by dates, or always on.
- **Website for viewers** (`/`): stream status, commands, games, heroes, economy, viewers list and public profiles, plus a personal page (`/me`) after signing in with Twitch (no permissions requested, no token stored). Viewers can hide their profile. The site is available in Russian, English and Ukrainian.
- **Admin panel** (`/admin`, streamer only): live control panel, viewers and their profiles, commands, games overview, economy, seasonal events, social links, settings (bot language, scene widgets, panel colors, database backups), test alerts. The panel itself is in Russian.
- **Bot languages**: English, Ukrainian, Russian (switchable without a restart).

## Roles

| Role | How they get in | What they see |
|---|---|---|
| Guest | nothing | public pages: `/`, `/commands`, `/games`, `/heroes`, `/economy`, `/viewers`, `/u/<name>`, `/privacy` |
| Viewer | "Log in with Twitch" on the site | the same plus `/me`: own profile, coin history, settings (hide profile) |
| Admin | the streamer's Twitch account only (`ADMIN_TWITCH_USER_ID`, or `TWITCH_USER_ID`) | everything above plus `/admin` |

## Quick start

Needs Node 22+ and pnpm 10.

```bash
pnpm install
cp .env.example .env.development    # Windows: Copy-Item
pnpm db:push:dev                    # creates data/dev.db
pnpm dev                            # Nuxt on :3001, bot off by default
```

Site: `http://localhost:3001/`, overlay list for OBS: `http://localhost:3001/overlays`, admin panel: `http://localhost:3001/admin`. Production runs on port 3000 with its own `prod.db`: `pnpm build && pnpm start`.

| | dev | prod |
|---|---|---|
| env file | `.env.development` | `.env.production` |
| port | 3001 | 3000 |
| database | `data/dev.db` | `data/prod.db` |
| bot | off (`BOT_ENABLED=false`) | on |
| command prefix | `!t` | `!` |

## Stack

- Nuxt 4, Pinia, Tailwind 4
- Prisma 7 + SQLite through `@prisma/adapter-libsql` (prebuilt binaries, nothing to compile)
- Bot: Node + TypeScript in `bot/`, Socket.io server inside the bot
- Nuxt UI for the admin panel, Phaser for the hero lane
- Vitest, GitHub Actions CI (tests with coverage threshold, typecheck, build)
- Production: Oracle Cloud VM, two systemd services (site and bot) behind Caddy, deployed from GitHub Actions on manual dispatch ([docs/DEPLOY.md](docs/DEPLOY.md))

## Structure

```
app/      Nuxt pages, components, Pinia stores; /overlay for OBS
server/   Nitro: Twitch OAuth, admin API (/api/admin), public and viewer API (/api/public, /api/me), rate limit
bot/      the bot (separate pnpm package): core, twitch, economy, games, stream, admin, commands, live
shared/   code shared by the bot and Nuxt (events, formulas, i18n, site texts, seasons)
prisma/   schema.prisma, default text commands (seed)
deploy/   systemd units and Caddyfile for the VM
scripts/  database copy and old-bot import scripts
tests/    unit tests for shared/
docs/     documentation
```

## Scripts

`pnpm dev`, `pnpm build`, `pnpm start`, `pnpm test`, `pnpm test:coverage`, `pnpm typecheck` (and `pnpm --filter bot typecheck` for the bot), `pnpm db:push:dev|prod`, `pnpm db:seed:dev|prod` (default text commands), `pnpm db:copy-prod-to-dev`, `pnpm db:sync-old` and `pnpm db:import` (moving data from the old Postgres-based bot, see [docs/MIGRATION.md](docs/MIGRATION.md)), `pnpm prisma:generate`.

After editing `prisma/schema.prisma` run `pnpm prisma:generate` and `pnpm db:push:dev`.

## Development workflow

- Work happens in `type/short-description` branches (`feat/...`, `fix/...`, `docs/...`) and goes through pull requests into `dev`; `dev` is merged into `main` through a pull request.
- CI (`.github/workflows/ci.yml`) runs tests with the coverage threshold, typecheck for the site and the bot, and a build on every pull request and on pushes to `main`.
- Deploy to the VM is manual: Actions → Deploy → Run workflow ([docs/DEPLOY.md](docs/DEPLOY.md)). Not during a stream.
- Dependabot opens weekly pull requests into `dev` (patch and minor updates in one group, each major separately).
- The project version lives in `package.json` (`0.B.C`) and is shown at the bottom of the admin sidebar; new features are listed in `shared/features.ts`.

## Docs

- [docs/DEPLOY.md](docs/DEPLOY.md): deploy to an Oracle Cloud VM with systemd and Caddy (Russian)
- [docs/MIGRATION.md](docs/MIGRATION.md): how the move from the old fox-sphere bot was done (Russian, done)
- [docs/ADMIN-UI.md](docs/ADMIN-UI.md): rules for the admin panel interface (Russian)
- [docs/spec.md](docs/spec.md): the original design: database schema, commands, socket events (Russian, partly historical)
- [docs/DESIGN.md](docs/DESIGN.md): overlay visual style (Russian)
- [docs/REFERENCE.md](docs/REFERENCE.md): detailed notes on every widget and feature (Russian)
- [docs/ROADMAP.md](docs/ROADMAP.md): what is done and what is next (Russian)

## Notes

Only pure code in `shared/` is covered by automated tests. Twitch, sockets and overlays are checked by hand on a live channel.

The now-playing widget reads the Windows media session, so it works only on Windows and is switched off by default in the scene (turn it on in the admin panel, Settings). On a Mac set `MUSIC_ENABLED=false`; on the Linux server it is always off.
