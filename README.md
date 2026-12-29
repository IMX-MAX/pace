# Pace

The shared project record for renovation contractors and their clients, from the first quote to the final walkthrough.

One Next.js app holds everything:

| Route | What |
| --- | --- |
| `src/app/(marketing)` | Marketing site: `/`, `/product`, `/pricing`, `/resources`, `/resources/[slug]`, `/blog`, `/blog/[slug]`, `/blog/rss.xml`, `/faq`, `/demo`, `/privacy`, `/terms` |
| `src/app/(inside)/(contractor)` | Contractor back office, starting at `/app` (placeholder) |
| `src/app/(inside)/(portal)` | No-account client link at `/p/[token]` (placeholder) |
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

The site, app and client link follow the Pace brand kit in `design.md`: paper `#F2F2EF`, ink `#191918`, signal `#FF391A` for primary actions. App tokens live in `src/styles/pace/`. Green, amber and red stay status-only.
