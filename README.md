# fox-sphere-nuxt

[![CI](https://img.shields.io/github/actions/workflow/status/LuckyFoxCode/fox-sphere-nuxt/ci.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=CI)](https://github.com/LuckyFoxCode/fox-sphere-nuxt/actions/workflows/ci.yml) ![Nuxt 4](https://img.shields.io/badge/Nuxt-4-00DC82?style=flat-square&logo=nuxt&logoColor=white) ![Vue 3](https://img.shields.io/badge/Vue-3-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-libSQL-003B57?style=flat-square&logo=sqlite&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

Personal Twitch bot, OBS browser-source overlays, viewer website, and admin panel for the [`luckyfoxcode`](https://www.twitch.tv/luckyfoxcode) channel — live at [fox-sphere.duckdns.org](https://fox-sphere.duckdns.org).

> **Note:** This is a single-channel personal production codebase, not a multi-tenant SaaS or plug-and-play template. It was rewritten from scratch to replace an older Docker + PostgreSQL setup (`LuckyFoxCode/fox-sphere`) with a simpler, zero-Docker SQLite stack. You can still clone and run it locally to explore the site and the built-in overlay emulator without Twitch credentials.

## Architecture

The project runs as two Node.js processes sharing a single SQLite database (in `WAL` mode) and a `shared/` TypeScript package:

```text
Twitch (Chat + EventSub)
        │
        ▼
  bot/ (Node + TS) ──── Socket.io ────► OBS Overlays (/overlay/*)
        │                                      ▲
        ├─── SQLite (WAL, Prisma + libSQL) ────┤
        │                                      │
        └─── Internal HTTP ◄── server/ + app/ (Nuxt 4 / Nitro)
                                    ├── Viewer Website (/)
                                    └── Admin Panel (/admin)
```

- **Web (`app/` + `server/`)**: Nuxt 4 + Nitro serves the public viewer site, OBS overlays (`ssr: false`), Twitch OAuth, and the streamer-only admin panel.
- **Bot (`bot/`)**: Standalone TypeScript package using Twurple for Twitch Chat & EventSub, running economy/game logic, and hosting the `Socket.io` server that pushes live events to overlays.
- **Shared (`shared/`)**: Pure TypeScript modules shared by both processes — Socket.io event contracts (`#shared/events`), game formulas, hero/achievement catalogs, i18n strings, and seasonal themes.

## Features

- **OBS Overlays (`/overlays`, `/overlay/scene`)**: Built in a custom "graphite stickers & paper" HUD style — chat, stream header (XP, level, roulette jackpot, active XP boost), queued alerts, flip-digit timer, now-playing card (Windows), Phaser hero lane, profile card, hero shop, and tower/raid-boss arenas.
- **Economy & Progression**: Coins and XP for chat activity, levels, watch streaks, achievements, VIP/founder roles, and Twitch channel point redemptions (stats check, leaderboard flex, and coin exchange).
- **Chat Games & Heroes**: Roulette with a shared jackpot (`!spin`), fishing (`!fish`), `!pivo`, weekly VIP lottery, collectible/upgradeable heroes (`!buy hero`, `!use hero`), Hero Tower (`!tower`), viewer/bot duels (`!duel`), and cooperative Raid Boss (`!boss`).
- **Viewer Website (`/`)**: Live stream status, commands, games, heroes, economy stats, viewer directory & public profiles (`/u/<name>`), changelog (`/changelog`), and a personal `/me` page via Twitch login (requests no extra permissions, stores no tokens). Available in English, Russian, and Ukrainian.
- **Admin Panel (`/admin`)**: Streamer-only control panel (in Russian) for live stream actions, text command editor, games overview, viewer profiles & coin history charts, seasonal themes, social links, scene widget toggles, database backups, error log, and test alerts.
- **Seasonal Themes**: Automatic or manual decorations (Christmas/New Year, Valentine's Day, affiliate anniversary, streamer birthday) across both the overlay scene and the website.

## Tech Stack

- **Frontend / Full-stack**: Nuxt 4, Vue 3, Pinia, Tailwind CSS 4, Nuxt UI (admin), Phaser 4 (hero lane)
- **Bot & Real-time**: Node.js 22+, TypeScript, Twurple, Socket.io
- **Database**: SQLite + Prisma 7 via `@prisma/adapter-libsql` (prebuilt binaries, no native build tools required)
- **Testing & CI**: Vitest (coverage threshold on `shared/`), `nuxt typecheck`, `tsc`, GitHub Actions
- **Production**: Oracle Cloud VM (Ubuntu, no Docker), two `systemd` services (`web` and `bot`) behind Caddy with automatic HTTPS, deployed via manual GitHub Actions workflow ([docs/DEPLOY.md](docs/DEPLOY.md))

## Running Locally

Requires **Node.js 22+** and **pnpm 10**.

```bash
pnpm install
cp .env.example .env.development    # Windows: Copy-Item .env.example .env.development
pnpm db:push:dev                    # creates data/dev.db
pnpm dev                            # Nuxt on :3001, bot disabled by default
```

Without Twitch credentials in `.env.development`, the public website and the **overlay/event emulators** (`/dev/events`, `/dev/roulette`, `/dev/seasons`, `/dev/achievements`, `/dev/messages`) still work locally.

| | Development (`dev`) | Production (`prod`) |
|---|---|---|
| Env file | `.env.development` | `.env.production` |
| Port | `3001` | `3000` |
| Database | `data/dev.db` | `data/prod.db` |
| Bot | Off by default (`BOT_ENABLED=false`) | On (`BOT_ENABLED=true`) |
| Command prefix | `!t` | `!` |

Useful URLs in dev:

- Viewer site: `http://localhost:3001/`
- Overlay directory for OBS: `http://localhost:3001/overlays`
- Combined overlay scene: `http://localhost:3001/overlay/scene`
- Event emulator: `http://localhost:3001/dev/events`
- Admin panel: `http://localhost:3001/admin`

## Project Structure

```text
app/        Nuxt pages, components, Pinia stores, assets (/overlay/*, /admin/*, /dev/*, site)
server/     Nitro API routes (/api/public/*, /api/me/*, /api/admin/*), Twitch OAuth, rate limiter
bot/        Twitch bot (separate pnpm package): core, twitch, economy, games, stream, admin, commands, live
shared/     Shared code between bot and Nuxt (events, formulas, i18n, site texts, seasons, features)
prisma/     SQLite schema (schema.prisma) and default text commands seed
deploy/     systemd unit files and Caddyfile for production VM
scripts/    Database copy and legacy PostgreSQL import/sync scripts
tests/      Unit tests for shared/ and bot economy/games
docs/       Project documentation (in Russian)
```

## Scripts

- `pnpm dev` — run Nuxt (`:3001`) and bot together
- `pnpm build` / `pnpm start` — build and run in production mode (`:3000`)
- `pnpm test` / `pnpm test:coverage` — run Vitest unit tests
- `pnpm typecheck` / `pnpm --filter bot typecheck` — type-check Nuxt and bot
- `pnpm prisma:generate` — regenerate Prisma client after editing `prisma/schema.prisma`
- `pnpm db:push:dev` / `pnpm db:push:prod` — push Prisma schema to SQLite
- `pnpm db:seed:dev` / `pnpm db:seed:prod` — seed default text commands

## Documentation

Project notes and operational guides live in `docs/` (written in Russian):

- [docs/REFERENCE.md](docs/REFERENCE.md) — detailed reference for overlays, Socket.io events, games, admin panel, and site
- [docs/DESIGN.md](docs/DESIGN.md) — "graphite stickers" visual design system for overlays
- [docs/ADMIN-UI.md](docs/ADMIN-UI.md) — admin panel UI conventions and mobile rules
- [docs/DEPLOY.md](docs/DEPLOY.md) — Oracle Cloud VM setup (`systemd`, Caddy, GitHub Actions)
- [docs/OPERATIONS.md](docs/OPERATIONS.md) — health monitoring, secret rotation, rollback, and live stream checklist
- [docs/ROADMAP.md](docs/ROADMAP.md) — feature status and live-channel verification checklist
- [docs/READINESS.md](docs/READINESS.md) — production readiness review and backlog
- [docs/MIGRATION.md](docs/MIGRATION.md) — historical notes on migrating from the old PostgreSQL bot
- [docs/spec.md](docs/spec.md) — original pre-development specification (historical)
