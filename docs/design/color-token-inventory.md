# Color token inventory

Snapshot of how color is defined and used in the app as of 2026-12-05 (`main` at 0820be7a),
taken before consolidating the tokens and choosing a new palette. Counts come from a scan of
`src/**/*.{ts,tsx}` (tests excluded) for utility classes (`bg-`, `text-`, `border-`, `ring-`,
`fill-`, ...), `var(--x)` and `[--x]` references.

## Summary

| | |
|---|---|
| Custom properties in `src/app/globals.css` | 336 |
| Color tokens registered with Tailwind (`--color-*`) | 66, of which 8 unused |
| Flow tokens (`--kt-*`), scoped to `[data-kt-flow]` | 31, used in 10 files |
| Literal colors in components (hex / rgb / oklch) | ~430 in 36 files (220 of them on the marketing homepage) |
| Tailwind palette classes (`bg-amber-100`, ...) | ~150 in 17 files |
| Distinct hues actually in use | 7: magenta, violet, blue, green, amber, red, neutral |

The hues are few. The problem is that each hue exists as several unrelated tokens, each lifted
from a different feature's design, so changing a hue means finding all of them.

## Where color is defined today

1. **shadcn base set** (`:root` / `.dark`): `background`, `foreground`, `card`, `popover`,
   `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`,
   `chart-1..5`, `sidebar-*`. Neutrals are shadcn's zinc (hue ~286, chroma ~0.005).
2. **Status additions**: `success`, `warning` (each with `-foreground`).
3. **Feature families**, each lifted from one design with its own comment:
   - `rsvp-{confirmed,declined,pending}` + `-tint` / `-strong` (Guests / Seating)
   - `warning-{tint,tint-border,solid,ink,strong}` (Schedules, locked plan)
   - `violet-{tint,strong}` (Schedules, timed and waiting)
   - `info-{tint,tint-border,solid,strong}` (Call Rounds)
   - `channel-{whatsapp,sms}` (Schedule Results)
   - `home-violet`, `home-violet-tint`, `home-wash` (Home)
   - `app-shell`, `app-nav*`, and the `.app-sidebar` override (Guests Desktop)
4. **`.theme-locked-light`**: a hand-made copy of the light `:root` block for guest-facing and
   marketing pages (used on 8 page roots). It has already drifted: it has no `--app-nav*`.
5. **Flow palette `--kt-*`** (`[data-kt-flow]`, sign-in, onboarding sheet, Save Event page):
   brand derived from `--primary`, but its own purple-tinted ink, surfaces, borders, shadows
   and wash, as hex / rgba, light and dark.
6. **Inline literals in components** (see below).

## Usage of registered tokens

Heaviest: `muted-foreground` 1040 uses / 252 files, `primary` 586 / 148, `muted` 271 / 143,
`destructive` 219 / 77, `card` 204 / 111, `foreground` 161 / 89, `border` 120 / 68,
`success` 92 / 34, `accent` 83 / 39.

Feature families:

| Family | Uses | Files |
|---|---|---|
| `rsvp-*` (9 tokens) | 151 | ~40 |
| `warning-*` (amber, 5 tokens + `warning`) | 117 | ~45 |
| `violet-tint/strong` | 28 | ~20 |
| `info-*` | 23 | ~15 |
| `home-violet*`, `home-wash` | 12 | 5 |
| `channel-*` | 4 | 1 |
| `app-nav*`, `app-shell` | 14 | ~8 |

**Unused**: `chart-1`, `chart-3`, `chart-4`, `chart-5`, `info-solid`, `sidebar-primary`,
`sidebar-primary-foreground`, `warning-foreground`. (`chart-2` has one use, on Home's status
strip.)

**Flow tokens**: `kt-ink` 50, `kt-brand` 36, `kt-border` 21, `kt-ink-muted` 14,
`kt-ink-faint` 13, `kt-brand-text` 11, `kt-card` 11, `kt-danger` 9, the rest 1-7 each.

## Findings

### 1. Two brand magentas
- App `--primary`: `oklch(0.592 0.249 333)` ≈ `#CC20BB` (dark `#FD63E9`).
- Marketing homepage and the flow designs: `#D23CC2`, with `#B92AAB` as the deep step. The
  homepage redefines `--primary: #D23CC2` locally, and `rgba(210,60,194,…)` appears as glow /
  shadow 20+ times.

### 2. Two neutral families
- shadcn zinc (hue ~286, near-zero chroma) for `background`, `foreground`, `muted*`, `border`.
- A purple-tinted ink used by every recent design: `#1A0B2E` (`--kt-ink`), `#4B3A63`, `#6E5F85`,
  `#EDE7F3`, the `.app-sidebar` override (hue 311-317), `--app-shell`, `--app-nav`.
- `rgba(26,11,46,x)`, which is that ink at low alpha, is used by hand for borders, shadows and
  scrims in 14 files outside the flow (guest toolbar, undo toasts, bulk-action bar, events page,
  install card, filter chips, ...). It should be a token.

So the app shell already reads as purple-tinted while the content inside it is neutral zinc.

### 3. One hue, several tokens

| Hue | Tokens carrying it |
|---|---|
| Green ~150-165 | `success`, `rsvp-confirmed*`, `channel-whatsapp`, `chart-2` |
| Amber ~70-95 | `warning`, `warning-tint/solid/ink/strong`, `rsvp-pending*`, `chart-4` (= `rsvp-pending`), `chart-5` |
| Red ~17-27 | `destructive`, `rsvp-declined*` (dark `destructive` = light `rsvp-declined`) |
| Blue ~249-257 | `info-*`, `channel-sms` |
| Violet ~285-295 | `violet-tint/strong`, `home-violet*` |
| Magenta 333 | `primary`, `ring`, `sidebar-primary`, `sidebar-ring`, `app-nav-active*` |

Many of these are Tailwind palette steps exactly: the neutrals are Tailwind's zinc,
`rsvp-confirmed*` is emerald 100/300/500/800, `rsvp-declined*` and `destructive` are red
100/300/400/600/800, `rsvp-pending*` is amber 100/300/400/800. The status tokens (`success`,
`warning`) and every family lifted from a feature design are hand-made values near them.

The pairing rule written in the `rsvp-*` comment (a 500-level solid for dots and bars, a tint
surface plus a strong text that clears 4.5:1) is good and is repeated for amber, violet and
blue. But each family names the steps differently (`ink` exists only for amber, `tint-border`
only for amber and blue, `solid` not for violet).

### 4. Separate categorical palettes
Five unrelated "pick a color per item" maps, all using Tailwind palette classes or hex:
- `src/lib/avatar-tint.ts` (32 classes)
- `src/features/admin/utils/avatar.ts` (oklch literals)
- `src/features/budget/components/payment-method-styles.ts` (25)
- `src/components/layout/more-nav-items.tsx` (22 + 3 hex)
- `src/features/seating/utils/group-color.ts` (18 hex)

### 5. Raw palette and literal hot spots
- `homepage-client.tsx`: 220 literals. The marketing page has its own complete palette
  (`#D23CC2`, `#A78BFA`, `#FFBCAD`, `#FFE08A`, `#B7E4C7`, `#6E5F85`).
- `confirmation-experience.tsx` (21) and `guest-event-page.tsx` (9): guest-facing pages
  writing zinc as `oklch(0.21_0.006_285.9)` etc. in arbitrary values.
- `expenses-hero.tsx` (14): the Schedules violet / amber / blue written as hex again.
- `home-hero.tsx` (13), `pricing-simulator.tsx` (10), `billing/utils/tone-class.ts`.
- `events-page.tsx`, `collaborators-list.tsx`, `tone-class.ts`: `amber-*` classes where
  `warning-*` tokens exist.
- `message-preview.tsx`: `zinc-*` classes for the WhatsApp phone frame.

### 6. Literals that should stay literal
Third-party brand colors: Google icons and button, Google Drive icon, the WhatsApp chat bubble
(`#DCF8C6`, `#075E54`) in `message-preview.tsx`, the WhatsApp green on the share button, the
map style in `google-map.tsx`, and the email template in `src/lib/email/` (inline CSS for mail
clients). Also `app/manifest.ts` (needs a literal).

### Also seen (not color)
Six font families are registered: Geist Sans / Mono, Rubik (12 uses), Heebo (6), Plus Jakarta
(1), Assistant (1). Worth settling in the same design-system pass.

## Proposed structure

Two layers, so a new palette means editing only the first.

**Layer 1: primitives.** One oklch ramp per hue, steps `50…950`, light values only, never used
in components:
`--brand-*` (magenta), `--violet-*`, `--blue-*`, `--green-*`, `--amber-*`, `--red-*`,
`--ink-*` (the neutral, zinc or purple-tinted per decision below).

**Layer 2: semantic.** What components use. Every value points at a primitive, and `.dark`
re-points it.
- shadcn names unchanged: `background`, `foreground`, `card`, `primary`, `muted`, `border`, ...
- One shape for every status family: `{solid, tint, tint-border, strong, ink}` for
  `success`, `warning`, `danger`, `info`, `accent-violet`, with the 4.5:1 rule written once.
- Domain aliases point at status families instead of owning values:
  `rsvp-confirmed → success`, `rsvp-pending → warning`, `rsvp-declined → danger`,
  `channel-whatsapp → green`, `channel-sms → blue`, `home-violet → accent-violet`.
- New: `--overlay-*` (scrim, hairline, soft shadow) for the `rgba(26,11,46,x)` uses.
- `categorical-1..8` for the five per-item palettes.

**Scoped sets** stop owning values:
- `.theme-locked-light` shares the light block (`:root, .theme-locked-light { … }`) instead of
  copying it, so it cannot drift.
- `--kt-*` becomes aliases of semantic tokens (or is removed in favor of them), keeping only
  what is truly flow-only (`kt-wash`, the shadows).

## Migration order

1. **Done.** Add primitives and re-point the existing semantic tokens at them, values
   unchanged. The ramps are in `src/app/palette.css` as `--palette-<hue>-<step>`, seeded
   from today's values, so they are irregular: a step exists only where a token used that
   color, and near-duplicates sit on in-between steps (amber alone has 18). Checked by
   compiling `globals.css` through Tailwind before and after and resolving all 400 custom
   properties in `:root`, `.dark`, `.app-sidebar`, `.theme-locked-light` and
   `[data-kt-flow]`: none changed. Gradients (`--home-wash`, `--kt-wash`), the unused
   `chart-*` and the `--kt-*` hex values still hold their own values.
2. **Done.** Collapse `.theme-locked-light` into the shared light block: the light block's
   selector is now `:root, .theme-locked-light`, and the class keeps only
   `color-scheme: light`. Same before/after check, now also resolving a locked page under
   `.dark`: the only change is `--app-nav*`, which the old copy lacked, so a locked page in
   dark mode used to inherit the dark nav colors. None of the 8 locked pages renders the
   app nav, so nothing visible moves.
3. **Done.** The `--kt-*` hex and rgba values moved into the palette as a new
   `--palette-ink-*` ramp (the onboarding design's purple ink, with its translucent steps)
   plus `magenta-250` and `black-a25/a30/a60`; `#fafafa` is `zinc-50` and `#ffffff` is
   `white`. They stay a scoped set of their own rather than aliases of the app tokens,
   because the ink is not zinc and pointing them at app tokens would change the flow
   screens. Only `--kt-wash` keeps raw values. Deleted the 8 unused tokens (`chart-1/3/4/5`,
   `info-solid`, `sidebar-primary`, `sidebar-primary-foreground`, `warning-foreground`) and
   the palette steps only they used. Checked as before, comparing as 8-bit sRGB plus 8-bit
   alpha (the minifier writes `rgba(26,11,46,.1)` as `#1a0b2e1a`): only the deleted tokens
   differ.
4. Replace literals and palette classes file by file. The survey found very few literals
   that equal an existing token, so this step changes what people see; see below.
5. Change the palette: replace the ramps with regular ones and re-point semantic tokens.
   Collapsing families onto one shape (`rsvp-confirmed → success`, and so on) belongs
   here, not earlier: the families are different colors today (`success` is hue 150 at
   L 0.6, `rsvp-confirmed` is emerald at L 0.696), so aliasing them changes what people see.

### What step 4 actually involves

Outside the marketing homepage and third-party colors, the literals fall into:

- **Shadows that never render.** The flat-design rule in `globals.css` sets `--tw-shadow`
  on `*` outside any layer, which beats every `shadow-*` utility (they live in
  `@layer utilities`), so no `shadow-*` class draws anything: about 100 of them in 60
  files, including the ~15 `shadow-[…rgba(26,11,46,x)…]` ones. That includes design intent
  that was presumably meant to show: the sign-in and onboarding card shadows
  (`shadow-[var(--kt-card-shadow)]`), the brand button shadow, and the 3px brand halo on
  focused flow fields (`focus-within:shadow-[0_0_0_3px_var(--kt-brand-ring)]`; the border
  still turns brand, so focus is visible). Only `[box-shadow:…]`, `ring-*`, text-shadow
  and drop-shadow escape it. Whether the app is flat or has a small shadow scale is a
  design-system decision; the classes were left in place until it is made.
- **Guest pages locked to light** (`confirmation-experience.tsx`, `guest-event-page.tsx`,
  `invitation-image-viewer.tsx`): zinc text written as `oklch(0.21_0.006_285.9)` etc. and a
  cream/pink set (`#FFF3F8`, `#FDF0F7`, `#FBF4EC`, `#FBF8F5`, `#FFFCFD`). One of them equals a
  token (`0.21…` is `zinc-900`); the rest are their own values. A "guest page" token set is
  the natural home.
- **Per-item color maps**: `seating/utils/group-color.ts` (Tailwind 500 hex), `lib/avatar-tint.ts`,
  `budget/components/payment-method-styles.ts`, `layout/more-nav-items.tsx`,
  `admin/utils/avatar.ts`, `budget/components/expenses-hero.tsx` (light/dark hex pairs).
  Each map uses different hues, so one shared categorical set changes some of them.
- **Brand and marketing**: `pricing-simulator.tsx`, `home-hero.tsx`, `onboarding-sheet.tsx`'s
  gradient, `billing/utils/tone-class.ts`, `ai-assistant.tsx`'s glow, `confetti.tsx`. These
  use the `#D23CC2` magenta and its violet/peach friends: the open brand decision.
- **Amber classes where `warning-*` exists** (`events-page.tsx`, `collaborators-list.tsx`,
  `tone-class.ts`): Tailwind amber differs from the Schedules amber.

Since most of this changes pixels anyway, and step 5 re-points everything again, the
cheaper order is to do step 4 against the new palette rather than snapping to today's
values and reviewing twice.

## Open decisions
- Which magenta is the brand: `#CC20BB` (app) or `#D23CC2` (marketing and flow)?
- Which neutral: shadcn zinc, or the purple-tinted ink the recent designs use?
- Does the marketing homepage join the token system or keep its own palette?
- Are the domain colors (RSVP, channel) fixed meanings that survive a palette change, or do
  they follow the new palette?
