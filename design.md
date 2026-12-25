# Design language

Extracted from [hoplite.sh](https://hoplite.sh/) (live CSS, branding page, landing). Pace adopts this language as **style**, not as a copy of Hoplite’s layout, horse mark, or product story.

Hoplite’s own brand page names three colours: Ink `#121212`, Ember `#FF3616`, Ground `#EAEAEA`. Ember is rare: one thing per view. The live marketing site is light-only; the product app has a full dark ladder. Pace keeps a theme toggle, so every rule below has a dark counterpart.

---

## 1. Principles

1. **Workmanlike, not decorative.** The product UI is the picture. Copy is short. Ornament is grain, hairlines, and one glow.
2. **Ink does the work. Ember is a signal.** Primary actions are charcoal keys. Ember marks brand, selection, live status, and one accent per view.
3. **Hierarchy by size and space, not weight.** Marketing headlines sit at 400–500. Bold is for labels inside product UI.
4. **Tonal depth, not drop-shadow theatre.** Hairlines, inset sheen, and 1–4px key shadows. Large blur shadows only on floating menus.
5. **One radius family.** Controls 10–12px, cards 12px, vaults 24px, pills only for chips and toggles.
6. **Status colour is not brand colour.** Green, amber, teal, violet mean state. Ember is not an error. Destructive red is not Ember.
7. **Motion is short and named.** Hover 150ms, menus 100–200ms, entrances 300ms. Reduced motion drops travel and keeps opacity.
8. **Pace keeps its own IA.** Quote → progress → change → bill → both sides → pricing → FAQ. Do not restage Hoplite’s agent-thread landing.

---

## 2. Colour

### 2.1 Brand (Pace = Hoplite Ember)

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--pace` / Ember | `#FF3616` | `#FF3616` | Logo chevron, selection wash, live marks, one accent |
| `--pace-ink` | `#B42318` | `#FF8589` | Ember used as **text** or small icon on ground |
| `--pace-soft` | Ember @ 12–18% | Ember @ 18–22% | Soft fills, selected rows, badges |
| `--pace-line` | Ember @ 40–50% | Ember @ 45% | Hairline on branded surfaces |
| `--pace-deep` | `#D21F00` | `#FF632A` | Pressed Ember, hover on Ember fills |
| `--pace-bright` | `#FF632A` | `#FF8589` | Glow cores, highlight streaks |

**Contrast.** `#FF3616` on `#F2F2F0` fails AA for small text (~3.6:1). Use `--pace-ink` for text. On Ember fills, prefer Ink `#121212` over white for 12–14px labels. White on Ember is allowed only for large/bold marks.

**Do not.** Paint large surfaces Ember. Use Ember as body text. Use Ember for errors. Recolour the Pace wordmark to Ember (wordmark stays Ink / white; only the chevron is Ember).

### 2.2 Marketing neutrals

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| Ground | `#F2F2F0` (page) / `#EAEAEA` (sunk) | `#141414` | Page behind everything |
| Ink | `#1A1A1A` / `#121212` | `#F2F2F0` | Headlines, primary keys |
| Ink soft | `#323232` | `#C8C8C8` | Body |
| Ink quiet | `#626261` | `#8A8A8A` | Meta, nav rest, captions |
| Paper | `#FAFAF9` / `#FFFFFF` | `#1D1D1D` | Cards, product frames |
| Graphite | `#C2C2C0` | `#3A3A3A` | Quiet rules |
| Hairline | Ink @ 10–16% | White @ 8–12% | Card edge, header rule |
| Night | `#1A1A1A` | `#0E0E0E` | Inverted vaults |
| Key face | `#1E1E1E` | `#F2F2F0` | Primary button |
| Key ink | `#F2F2F0` | `#1A1A1A` | Primary button label |

### 2.3 Gray ladder (product)

Light: `#FFF` `#FCFCFC` `#F9F9F9` `#F4F4F4` `#EFEFEF` `#EAEAEA` `#E3E3E3` `#DCDCDC` `#D2D2D2` `#A8A8A8` `#8A8A8A` `#7D7D7D` `#656565` `#5B5B5B` `#2E2E2E` `#252525` `#121212`.

Dark climbs from `oklch(14.5% 0 0)` to `oklch(95% 0 0)`. Surface is the floor; chrome, well, popover step up.

### 2.4 Status (never brand)

| State | Fill | Ink on light |
| --- | --- | --- |
| Ready / approved / added | `#33903C` | `#246E24` |
| Waiting / attention | `#BB6E00` | `#8A5A00` |
| Running / in progress | `#3268D8` / teal `#04869C` | matching ink |
| Failed / removed / closed | `#E02C10` | deeper red |
| Merged | `#7D40C8` | deeper violet |
| Archived / idle | muted gray | faint |

Green on the landing means **approved**. Amber means **waiting on the client**. Do not use Ember for either.

### 2.5 Glow (hero and closing only)

Warm streaks, never a full-page gradient wash:

- Core `#FDF7E5` → `#FAE0B0` → `#F9AF72`
- Ember halo `#F8834B` / `#FF3616`
- Cool counter-streak `#4EB0F2` at low opacity (Hoplite’s blue ribbon)
- Plum `#B16887` as a thin edge, not a fill

Glow sits **behind** product frames, masked so type stays on clean ground. Dark mode: same hues, lower opacity, no white bloom.

### 2.6 Selection, focus, hover

- Selection: Ember @ ~28% (light), Ember @ ~32% (dark).
- Focus: 2px Ink ring, 2–4px offset. On Ember fills, ring is Ink.
- Hover wash: Ink @ 4% (light), White @ 6% (dark).
- Press wash: Ink @ 7% / White @ 10%.

---

## 3. Type

### 3.1 Families

| Role | Face | Fallback |
| --- | --- | --- |
| Marketing display + body | System UI (`-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, Roboto) | same stack |
| Product UI | Geist | system UI |
| Meta, IDs, diffs, timestamps | Geist Mono | `ui-monospace`, Menlo |
| Optional accent labels | Chakra Petch, 12px, `.08em`, uppercase | mono |

Pace app may keep Inter for dense contractor UI. Marketing headlines use the system stack so they match Hoplite’s live landing (weight 400, not Inter 650).

### 3.2 Marketing scale

| Role | Size / line | Weight | Tracking |
| --- | --- | --- | --- |
| Display XL | 96 / 1.06 | 400 | −0.01em |
| Display | 64 / 68 | 400 | −0.01em |
| H1 hero | 56 / 60 | 400 | default |
| H2 section | 44 / 48 | 400 | default |
| H3 | 32 / 40 | 400–500 | default |
| H4 | 24 / 32 | 400–500 | −0.01em |
| H5 | 20 / 28 | 500 | −0.01em |
| Lead | 18 / 28 | 400 | pretty wrap |
| Body | 16 / 24 | 400 | |
| UI / nav | 14 / 20 | 500 | |
| Caption | 12 / 16 | 500 | |
| Tag | 12 mono | 500 | `.08em` uppercase |

Phone: H1 drops to 44/48. Do not go below 16px for inputs (iOS zoom).

### 3.3 Product scale (14px root)

Meta 11 · Mini 12 · Small 13 · Regular 14/20 · Large 16/22 · Title3 18 · Title2 22 · Title1 26. Tracking tightens as size grows (`−0.006em` body → `−0.02em` title).

### 3.4 Rules

- Headlines `text-wrap: balance`. Leads `pretty`. Max ~40–60ch beside UI.
- Tabular nums on money, percents, dates.
- No italic for emphasis. Use Ink vs quiet, or Ember ink once.
- Truncate with ellipsis; never shrink type to fit a chip.

---

## 4. Space and layout

4px grid. Named steps: 4 8 12 16 20 24 32 40 48 64 80 96 128.

| Token | Desktop | Phone |
| --- | --- | --- |
| Page max | 1280px | 100% |
| Gutter | 64px | 24px (16px under 400) |
| Header | 64px + safe area | 56–64px |
| Section Y | 80px | 56px |
| Section head gap | 48px | 24px |
| Card pad | 20–28px | 16–20px |
| Control gap | 12px | 12px, wrap |

Marketing is a single wide column. Product frames may sit in a second column or overlap; copy stays left-aligned except closing CTA and pricing.

Sticky header. Content starts below it (`padding-top` ≥ header). Anchor targets `scroll-margin-top` ≥ header + 16px.

---

## 5. Shape, edge, elevation

| Radius | Use |
| --- | --- |
| 2–4 | Micro ticks, pixel status |
| 8 | Nav hover, small chips |
| 10 | Compact controls |
| 12 | Buttons, cards, inputs, frames |
| 14 | Large controls |
| 18–24 | Vaults, phone, sheets |
| 999 | Pills, avatars, toggles |

Hairline: 1px (0.5px where the engine allows). Cards: paper fill + hairline + `0 1px 2px rgb(0 0 0 / 0.04)`. Keys: inset top sheen + 1px rim + short drop.

Floating menus: hairline + `0 8px 24px -8px rgb(0 0 0 / 0.18)`. No coloured shadows except Ember focus on branded controls.

Grain: fractal noise at ~6% opacity over ground. Overlay blend on night vaults at ~40%. Disable grain under `prefers-reduced-transparency` if it muddies text.

`corner-shape: superellipse(1.5)` where supported; otherwise circular radii above.

---

## 6. Motion

| Token | Value | Use |
| --- | --- | --- |
| Ease out | `cubic-bezier(.16, 1, .3, 1)` | Default |
| Settle | `cubic-bezier(.32, .72, 0, 1)` | Sheets, header dock |
| Fast | 150ms | Hover, colour |
| Base | 200ms | Press, chevron |
| Slow | 300ms | Entrance |
| Menu exit | 100ms | Faster than enter |
| Highlight | 2s | One-shot flash |

Entrances: 8–16px rise, optional 4px blur that **must clear** when settled. Stagger 45–60ms, max ~6 items.

`prefers-reduced-motion: reduce`: no parallax, no marquee, no glow drift, no blur rise; opacity only. `prefers-contrast: more`: hairlines ≥ 22% ink, quiet text darkens.

---

## 7. Components

### 7.1 Buttons

Height **40px** marketing, 32px dense app. Radius 12. Label 14/500. Gap 8.

| Kind | Light | Dark |
| --- | --- | --- |
| Primary key | Fill `#1A1A1A`, label `#F2F2F0`, top sheen | Fill `#F2F2F0`, label `#1A1A1A` |
| Line / secondary | White @ 56%, Ink label, hairline | White @ 8%, light label |
| Ghost | No fill, quiet label | same |
| Destructive | Soft red wash, red label | same, lifted red |
| Ember (rare) | Ember fill, Ink label | Ember fill, Ink label |

Hover: primary lightens ~6%. Line fill goes to white @ 88%. Active: 1px down or scale 0.96. Disabled: 50% opacity, no pointer. Loading: label stays, control inert. Icon-only: 32–40px square, same radius.

Focus-visible always. Never remove outline without a 2px replacement.

### 7.2 Header

Sticky, full bleed, ground fill after scroll. Logo left. Links 14/500, quiet until hover/current. Current = Ink. Dropdown: paper sheet, 12px radius, 8px pad, items with 32px icon well.

Right: theme, Sign in (ghost), one primary key. Phone: burger → sheet under header, 42px rows, two actions.

Do not use a floating frosted capsule as the default marketing chrome.

### 7.3 Cards and product frames

Paper on ground. 12px radius. Hairline. Optional 12–16px inner pad for UI captures. Frames may clip overflow. Overlap is allowed; z-order must keep CTAs clickable.

Empty frame: quiet caption, no fake data. Loading: skeleton bones in gray-6, no shimmer if reduced motion.

### 7.4 Inputs

Height 36–40. Radius 12. Hairline. Placeholder quiet. Focus: 2px Ink (or Ember on branded forms). Invalid: destructive ring + text, never Ember. Disabled: 50%, no edit.

Email capture: field + primary key in one row; stacks under 600px. Error announced in toast + `aria-invalid`.

### 7.5 Chips, badges, tags

Chip: 24–28px, 8px radius, hairline, 12–13px. Badge: status colour only. Tag: mono uppercase. Count pills: Ink fill, key-ink text.

### 7.6 FAQ

Full-width rows, hairline between. Summary 16–18px. Icon rotates or plus→minus. Open answer quiet, max 62ch. Keyboard: Enter/Space. One open at a time is optional; do not trap focus.

### 7.7 Nav menus and sheets

Open on click; hover-open only for fine pointers. Escape closes and restores trigger focus. Outside pointer closes. `aria-expanded` + `aria-controls`. Phone sheet: scroll lock optional; must close on route change.

### 7.8 Toasts

Bottom-end, 356px max, 12px radius, paper, hairline. Status icon uses status colour. Auto-dismiss; hover pauses. Reduced motion: fade only. Stack with 12px gap; older toasts scale down.

### 7.9 Footer

Quiet columns, 14px links, 13px headings. Base row: copyright, status dot (green = operational). Giant wordmark: Ink @ 8–14%, never Ember. Closing CTA: centred title + two keys, glow behind, not a heavy black billboard unless the vault pattern is used.

### 7.10 Dark vault

One inverted band per page max. Night fill, white title, 80% white lead, 24px radius, grain overlay, Ember index ticks. Inner cards stay paper or 8% white hairline. Do not put Ember body text on night.

---

## 8. Marketing page patterns (style, not a layout clone)

Use these **materials**. Arrange them for Pace’s story.

| Pattern | Style rules |
| --- | --- |
| Hero | Left copy, 56px/400 title, 18px lead, two keys. Product UI as the visual, glow behind. No 3D tilt. |
| Proof strip | Quiet trade/tool names, hairline band, pause on hover. |
| Feature | Title + lead, then a live or captured product frame. |
| Split | Two paper cards, equal weight. |
| Stats | Three figures, hairline dividers, tabular nums. Ember not required. |
| Quote | 24–36px/400, attribution quiet. |
| Pricing | Two cards; recommended plan may invert to night or Ink key, not Ember fill. |
| FAQ | As §7.6. |
| Close | Centred, two keys, glow. |

Inner marketing pages (Product, Pricing, Resources, FAQ, Demo, Sign in) share header, footer, ground, type, and keys with the landing.

---

## 9. Product UI inside frames

Mockups use the **app** ladder, not marketing display type.

- Window: 12px radius, hairline, paper.
- Sidebar 231px when shown; 40px titlebar if desktop chrome is drawn.
- Rows 32–40px. Meta 11–12px quiet. Mono for IDs (`CO-3`, `#482`).
- Diff: added green, removed failed-red. Counts `+84 −23`.
- Pixel/status marks 12px. Working may step-animate; reduced motion = static lit ring.
- Avatars 24px, initials, Ink or job colour. Job colour “Pace” = Ember.
- Client phone: 12–24px screen radius, no fake 3D. Approve is a primary key. Success toast uses status green.

Interactive demos (quote toggles, change approve, bill scrub) keep their behaviour. Restyle chrome only.

---

## 10. Pace adoption map

| Surface | Adopt |
| --- | --- |
| Brand accent | Ember replaces periwinkle `#909CC2` everywhere `--pace` is read |
| Logo chevron / mark | Ember |
| Marketing ground, type, keys, header, footer | This document |
| Landing sections | Pace IA, Hoplite materials |
| Contractor app / portal | Keep Whirl structure; Ember for brand marks, selection, today, unread. Status colours unchanged |
| Client-branded portal | Contractor `--client-brand` still wins over Pace Ember |
| Default colour picker / job swatch “Pace” | `#FF3616` |

---

## 11. Use cases

| Use case | Apply |
| --- | --- |
| First visit, light | Ground, system headline, Ink keys, Ember chevron only |
| First visit, dark | Night ground, light keys, Ember chevron, glow dimmed |
| Book a demo | Line button in hero; primary on `/demo` submit |
| Get started | Primary key → `/pricing` or `/sign-in` |
| Client opens `/p/[token]` | App/portal chrome; contractor brand if set |
| Contractor in `/app` | Dense product type; Ember on current job, today, unread |
| Pricing toggle | Segmented control; price swap 180ms; reduced motion = instant |
| Quote add-on on/off | Checkbox key; locked rows stay pressed and inert |
| Change approve | Primary key; success toast; total updates both sides |
| Bill compare drag | Handle uses Ink or Ember, 44px hit target |
| FAQ deep link | Open target, scroll with header offset |
| 404 | Logo, short copy, two keys, no marketing glow required |
| Print | Hide header/footer glow; Ink on white; Ember chevron may stay |
| Email HTML | Not this system; keep transactional mail simple |

---

## 12. Edge cases

| Case | Rule |
| --- | --- |
| Ember + destructive on one view | Separate them: Ember = brand/live, red = error. Never the same chip. |
| Ember + approved green | Green wins for approval. Ember stays on the logo. |
| Low-contrast Ember text | Switch to `--pace-ink`. |
| White text on Ember 12px | Fail. Use Ink text or enlarge/bold. |
| Theme flash | Theme script before paint; no transition on first load. |
| System theme + saved override | Saved `pace-theme` wins. |
| 320px width | Gutters 16px; CTAs stack; tables scroll-x; no hover-only actions. |
| 200% zoom | Header wraps or burger; no clipped focus rings. |
| Long German/French labels | Buttons grow; do not truncate primary CTA. |
| Missing webfont | System stack; layout must not jump more than 1 line. |
| Image/logo fail | Wordmark text “Pace”; mark is inline SVG. |
| JS off | Demos show default state; FAQ is native `<details>`; links work. |
| Reduced motion | Static glow, no marquee, no footer parallax. |
| Reduced transparency | Opaque header and sheets; no backdrop blur. |
| High contrast | Stronger hairlines; quiet text → Ink soft. |
| Forced colours | System colours; keep focus visible. |
| Touch | 40px min targets; no hover-only menus. |
| Keyboard | Skip link; visible focus; Escape closes overlays. |
| Screen reader | Icon buttons named; decorative glow `aria-hidden`; live totals `aria-live` polite. |
| Overflow | `overflow-x: clip` on landing; frames clip their own UI. |
| Sticky + hash | `scroll-margin-top` clears header. |
| iOS input zoom | Inputs ≥ 16px or accept zoom; prefer 16px on phone forms. |
| Safe area | Header and toaster respect `env(safe-area-inset-*)`. |
| Empty pricing / FAQ | Do not render hollow cards; hide the section. |
| Demo submit fail | Keep field values; show error text; re-enable submit. |
| Toast during nav | Toasts unmount with the marketing layout provider. |
| Client brand = Ember | Allowed; still keep status green/amber distinct. |
| Client brand low contrast | Portal must darken/lighten brand for text via existing brand ink rules. |
| Print / PDF receipt | No grain, no glow. |
| OG / theme-color | Light `#F2F2F0`, dark `#141414`. |
| Favicon | Pace mark in Ember, not Hoplite’s horse. |

---

## 13. Do / don’t

**Do** keep one Ember moment per view. **Do** let product UI carry the page. **Do** use Ink keys for the main action. **Do** keep Pace copy, routes, and demos.

**Don’t** clone Hoplite’s horse, YC badge, agent threads, or section order. **Don’t** flood the page with Ember. **Don’t** use heavy Inter 650 headlines on marketing. **Don’t** put status meaning on Ember. **Don’t** add decorative gradients to buttons.

---

## 14. Token snippet (Pace)

```css
.pace {
  --pace: #ff3616;
  --pace-ink: #b42318;
  --pace-soft: color-mix(in oklab, #ff3616 16%, transparent);
  --pace-line: color-mix(in oklab, #ff3616 45%, transparent);
  --pace-deep: #d21f00;
}
.dark .pace {
  --pace-ink: #ff8589;
  --pace-soft: color-mix(in oklab, #ff3616 22%, transparent);
}
```

Marketing ground: light `#f2f2f0`, dark `#141414`. Primary marketing key: Ink, not Ember.
