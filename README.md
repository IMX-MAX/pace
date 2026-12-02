# Pace

The shared project record for renovation contractors and their clients: one link from the first quote to the final walkthrough.

This repo holds the Pace front-end prototype: contractor screens, the no-account client link, and the marketing landing page. Every page builds to a single self-contained HTML file (font, icons, CSS and JS inlined).

| Page | What it is |
| --- | --- |
| `dist/landing.html` | Landing page: interactive client link, quote builder, scroll-run build timeline, change-order demo, quote-vs-bill comparison, pricing |
| `dist/pace.html` | Contractor dashboard: active jobs, quotes awaiting approval, decisions holding up work |
| `dist/pace-project.html` | Project: itemized quote, schedule, photos, change orders (`?tab=changes`), private job costs |
| `dist/pace-quote.html` | Quote builder with live totals, HST and payment schedule |
| `dist/pace-bill.html` | Final bill traced to the quote and every approved change |
| `dist/pace-schedule.html` | Schedule across all jobs |
| `dist/pace-client.html` | Client link (no account): what's included, progress, decisions, traceable total |

Approving a change on the client link updates the agreed total, finish date and history on every page (demo state lives in `localStorage`; add `?reset=1` to restore it). `?theme=light|dark` forces a theme.

## Build

```sh
bun run build          # src/ -> dist/
node scripts/sweep.mjs # load every page (light/dark, desktop/mobile), report errors + overflow
node scripts/capture-landing.mjs light   # landing screenshots into shots/
```

The sweep and capture scripts drive Chrome over CDP on `localhost:29229`.

## Design

- Built on a design kit extracted from Whirl's `apps/v2` (tokens, components, motion springs) with Apple-style motion and reduced-motion fallbacks.
- Monotone UI with one brand color, `#909CC2`, for small accents. Green, amber and red only mean status.
- Logo: `assets/pace-logo.svg` (wordmark + chevrons), `assets/pace-mark.svg` (chevrons), source sheet `assets/pace-logo-source.svg`.
- Icons: Tabler (`tabler/icons`), only the ones in use.

## Layout

- `src/css`: `tokens`, `base`, `components`, `shell`, `pages` (kit), `reno` (Pace app), `landing` + `landing2` (landing page).
- `src/js`: `spring.js` (interruptible springs), `kit.js`, `shell.js`, `charts.js`; `reno/` shared Pace data + renderers; `pages/pace-*.js`; `landing/` + `landing2/` landing behaviour. Every module tears down its listeners, observers and timers.
- `src/partials`: shared head, sidebar, footer and pricing.
