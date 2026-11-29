# fox-sphere-nuxt

A personal Twitch bot and OBS overlays for the `luckyfoxcode` channel. One channel, no multi-tenant setup, no Docker. Runs on Windows and Mac.

The bot reads chat and EventSub events, keeps a small economy in SQLite, and pushes everything to browser-source overlays over Socket.io.

## Features

- **Overlay for OBS** in a "graphite stickers" style: chat, stream header with XP and level, alerts, hero lane, profile card, shop, timer, now-playing.
- **Alerts**: follow, raid, channel point rewards, subs, gifts, bits, level-ups.
- **Economy**: coins and XP for viewers, levels, watch streaks, achievements, roles (VIP, founder).
- **Games**: roulette with a shared jackpot, fishing, beer (`!pivo`), a tower, VIP lottery.
- **Heroes**: viewers collect and equip heroes that walk along the bottom of the screen.
- **Stream tools**: XP boost, timer, announcements and shoutouts.
- **Admin panel** (`/admin`): viewers, commands, games overview, settings, database backups, test alerts.
- **Bot languages**: English, Ukrainian, Russian (switchable without a restart).

## Quick start

Needs Node 22+ and pnpm 10. A step-by-step guide for non-developers: [docs/SETUP.md](docs/SETUP.md).

```bash
pnpm install
cp .env.example .env.development    # Windows: Copy-Item
pnpm db:push:dev                    # creates data/dev.db
pnpm dev                            # Nuxt on :3001, bot off by default
```

Overlay: `http://localhost:3001/overlay`. Production runs on port 3000 with its own `prod.db`: `pnpm build && pnpm start`.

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
- Vitest, GitHub Actions CI (tests with coverage threshold, typecheck, build)

## Structure

```
app/      Nuxt pages, components, Pinia stores; /overlay for OBS
server/   Nitro: Twitch OAuth and admin API
bot/      the bot (separate pnpm package): core, twitch, economy, games, stream, admin, commands, live
shared/   code shared by the bot and Nuxt (events, formulas, i18n)
prisma/   schema.prisma
tests/    unit tests for shared/
docs/     documentation
```

## Scripts

`pnpm dev`, `pnpm build`, `pnpm start`, `pnpm test`, `pnpm test:coverage`, `pnpm typecheck`, `pnpm db:push:dev|prod`, `pnpm db:copy-prod-to-dev`, `pnpm prisma:generate`.

## Docs

- [docs/SETUP.md](docs/SETUP.md): run the bot on your own channel
- [docs/spec.md](docs/spec.md): database schema, commands, socket events (Russian)
- [docs/DESIGN.md](docs/DESIGN.md): overlay visual style (Russian)
- [docs/REFERENCE.md](docs/REFERENCE.md): detailed notes on every widget and feature (Russian)
- [docs/ROADMAP.md](docs/ROADMAP.md): what is done and what is next (Russian)

## Notes

Only pure code in `shared/` is covered by automated tests. Twitch, sockets and overlays are checked by hand on a live channel.
