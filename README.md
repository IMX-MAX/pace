# Pace

The shared project record for renovation contractors and their clients, from the first quote to the final walkthrough.

One Next.js app holds everything:

| Route | What |
| --- | --- |
| `src/app/(marketing)` | Marketing site: `/`, `/product`, `/pricing`, `/resources`, `/resources/[slug]`, `/faq`, `/demo`, `/sign-in` |
| `src/app/(contractor)` | Contractor back office, starting at `/app` (placeholder) |
| `src/app/(portal)` | No-account client link at `/p/[token]` (placeholder) |
| `src/db` | Drizzle schema for Neon Postgres; migrations in `drizzle/` |
| `prototype/` | The original HTML design kit and screens the app is being built from |

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Neon Postgres · Drizzle · Bun · Tabler icons

## Setup

```sh
bun install
cp .env.example .env.local   # pooled DATABASE_URL + direct DATABASE_URL_UNPOOLED from Neon
bun run db:migrate
bun run build && bun run start
```

## Scripts

| Script | Does |
| --- | --- |
| `bun run lint` / `bun run typecheck` | ESLint / `tsc --noEmit` |
| `bun run db:generate` | New migration from schema changes |
| `bun run db:migrate` | Apply migrations (uses the direct connection) |
| `node scripts/sweep-site.mjs [--shots]` | Load every route in light/dark, desktop/phone against a running server; report runtime errors and overflow |
| `bun run prototype:build` | Rebuild the HTML prototype |

## Design

Marketing style follows `design.md` (extracted from Hoplite): ground `#F2F2F0`, ink keys, Ember `#FF3616` as the rare Pace accent. App tokens still live in `src/styles/pace/`. Green, amber and red stay status-only.
