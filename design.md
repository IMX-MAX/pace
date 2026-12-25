# Design language

Pace brand kit v2, used by the site, the contractor app and the client link. The app sets it smaller and denser.

## Principles

1. **Every job, on record.** The page shows the quote, the change, the photos, and the bill. Copy stays short and specific.
2. **Signal marks the next step.** `#FF391A` is for primary actions and the mark. It is not body text and not an error.
3. **Ink does the reading.** Headlines and copy are `#191918` on paper. Secondary text is graphite `#62625E`.
4. **Records sit on chalk.** Cards and product frames are `#FCFCFA` with mortar `#D2D2CD` edges.
5. **One pixel word.** Georgia italic plus the pixel effect is reserved for a single display word.
6. **Labels are Menlo.** Kickers, step numbers, and record metadata are uppercase Menlo.
7. **Status has a written label.** Green, amber, and red never stand alone, and they are not Signal.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| Ink | `#191918` | Headlines, copy, button text on Signal |
| Signal | `#FF391A` | Primary actions, the mark, one accent |
| Paper | `#F2F2EF` | Page background |
| Chalk | `#FCFCFA` | Record surfaces |
| Graphite | `#62625E` | Secondary text |
| Mortar | `#D2D2CD` | Dividers |

Ink on Signal for button text. Pair each status colour with a written label.

## Type

| Role | Face | Size |
| --- | --- | --- |
| Display | Helvetica Neue Medium | 40–88 / 1.09, tracking `-0.05em` |
| Pixel word | Georgia Italic | one word only |
| Body | Helvetica Neue Regular | 18 / 1.45, tracking `-0.02em` |
| Label | Menlo Regular | 12–14, uppercase |

The brand kit does not bundle fonts. The site uses Helvetica Neue, Menlo, and Georgia when they are installed, and loads open fallbacks only when they are missing. The Medium fallback, `pace-sans-medium.woff2`, is TeX Gyre Heros Regular with its outlines thickened. Georgia stays reserved for the pixel word.

## Logo

Use Pace-Signal on light surfaces and Pace-Reverse on dark ones. Full logo at 104px wide or more. Below that, the mark alone down to 20px. Leave half the mark height clear on every side.

## Shape

Primary actions: Signal fill, ink label, 6px radius, 14px 22px padding. Record cards: chalk, 1px mortar edge, 8px radius. 

## Marketing

The homepage is the record of one job, 18 Palmer Ave. Its data lives in `src/content/sample-job.ts` and every section reads from it, so the numbers always agree.

- **Opening.** A herringbone tile wall in signal tones, bare towards the headline and laid at the far side. This is the one place signal covers a large area. Below it, the contractor's job page and the client link, drawn with the app's own components (`src/components/preview`), share state: approving on one updates the other.
- **Story.** One house and five chapters (quote, build, change, approval, bill) share one pinned stage in `src/components/landing/job-story.tsx`. The kit's house is drawn live on a canvas: it goes back to a plan, builds from the ground up, lifts its upper floor for the change order and closes at the bill. The job record writes one line per chapter.
- **Ink means open.** The stage turns ink only while the house is open, matching the kit's light Residence and dark Assembly drawings.
- **Below the story.** A working sample job, a crew and client view of the same rows, plans, answers.
- **Inner pages.** A left headline, then the page's own content in a frame over the tile wall. Pages without a panel carry a drawing beside the title.
- **Blog and resources.** One filterable list (`card-feed.tsx`): the first card runs full width, the rest sit three across. Posts live in `src/content/posts.ts`; the feed is `/blog/rss.xml`.
- **Navigation.** Logo and links sit together on the left as plain type; Product and Resources open a panel with a drawing. Sign in and one ink button sit on the right. No rule until the page moves.
- **Tile wall.** Herringbone tile in signal tones, bare towards the headline and finished at the far corner. It lays itself once, then single tiles change colour.
- **Devices.** The window and the phone are light glass, never black.
- **Link preview.** `scripts/og-card.mjs` renders `src/app/opengraph-image.png`.
- **Artwork.** `scripts/house-art.py` splits the kit's two drawings into the layers in `src/components/landing/art/` and traces the pixel word. Rerun it if the kit changes.
- **Reduced motion.** Chapters switch in place. Nothing scrubs.

The opening reads “Every job, on record.” with “record.” as the one pixel word. Primary action Start a project. Secondary action View a sample job.

## Drawings

- `DitherScene` (`src/components/art/`) draws houses, cranes and hills as halftone dots. Each scene is a function of time in `scenes.ts`. Use it behind or beside content, in `mortar`-like greys, and pass `clear` to keep dots away from words.
- `AsciiArt` is for places with nothing in them yet: no jobs, no photos, no messages.
- Both are decorative, change slowly, stop off screen and hold still under reduced motion. One drawing per view, plus the strip in the rail or masthead.

## Product

- Styles are in `src/styles/pace/product.css`; tokens in `tokens.css`.
- **Rail.** One shade under the page. The current place is a chalk tab, and an open job lists its sections on a drawn line.
- **Start box.** The dashboard opens with search and the usual next steps in one box.
- **Settings.** Sections sit on the page, split by rules, not boxed.
- **Client link.** If a contractor sets a brand colour, it leads and our buttons step back to ink.
- Destructive actions are tinted red, never solid.

## Voice

Write like a good site lead. Name the job, the change, the cost, and the date. “Change 004 approved. We added $320 to the job total.”

## Do not

Paint large surfaces Signal outside the opening light. Use Signal as small text on paper. Pixelate more than one word. Recolour status green, amber, or red to Signal.
