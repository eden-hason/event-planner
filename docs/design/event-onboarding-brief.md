# Event Onboarding, Sign-in and Events Page - Design Brief

**For:** Claude Design
**Date:** 2026-11-18
**Product:** Kululu - event guest management for the Israeli market (Hebrew, RTL)

A redesign of how someone enters Kululu and creates their first Event. Read alongside:

- [`CONTEXT.md`](../../CONTEXT.md) - binding vocabulary, especially **Events Page** (new),
  **Visitor**, **Draft Event**, **Owner**, **Sign-in Method**, **Home**. Never say "guest" for
  someone without an account: a **Guest** is a person invited to an Event
- [ADR 0059](../adr/0059-the-front-door-is-sign-in-with-a-way-to-try-without-signing-up.md) -
  sign-in is the front door, with "Try without signing up"
- [ADR 0060](../adr/0060-events-are-created-from-the-events-page.md) - the Events Page, the
  onboarding sheet, profile at the end of sign-in
- [ADR 0028](../adr/0028-a-visitor-plans-freely-and-saves-to-reach-out.md) - what a Visitor
  may do, and the Save Event page, which is unchanged
- [`onboarding-flow-brief.md`](./onboarding-flow-brief.md) - the current takeover. Its
  per-step behavior (validation, skips, title building) still applies. Its layout, the
  building Event card and the welcome-back screen do not
- Visual source of truth for the app's look: the implemented Home
  (`src/features/home/`) and the Save Event page (`SaveScreen.dc.html`, `--kt-*` tokens)

---

## 1. What we are designing

Three connected surfaces:

1. **The sign-in screen** - the one front door, with its phone, code and new profile steps
2. **The Events Page** - a new account-level page: the person's Events, or a welcome
3. **The onboarding sheet** - creating an Event, as a modern step-by-step onboarding over
   the Events Page

The goal is that from the first screen the person feels **already inside Kululu**: the same
fonts, tokens and top bar as the app, not a marketing takeover that later hands off to it.

## 2. Who this is for

- **Someone new**, usually one half of a Couple, on a phone, arriving from the homepage or an
  ad. They may want an account now, or just want to look around
- **A returning Owner on a new device**, who must find "sign in" immediately rather than be
  asked what they are celebrating
- **A co-planner** following a Co-planner Link, who needs to sign in and get to the shared
  Event. They never see "Try without signing up" or the Events Page empty state

## 3. The flow

```
homepage CTA / /login / any signed-out app link
        │
        ▼
 ┌─ Sign-in screen ────────────────────────┐
 │  phone (primary) · Google · Try without │
 └─────────────────────────────────────────┘
   │ phone → code         │ Google         │ Try without signing up
   ▼                      ▼                ▼  (Visitor created here)
 new account? ── yes ──► Profile step      │
   │ no                    │               │
   ▼                       ▼               ▼
 has a published Event? ─ yes ─► that Event's Home  (unchanged)
   │ no
   ▼
 Events Page ── "Create event" ──► Onboarding sheet (/app/new)
                                     type → names → date → venue → payoff
                                                                    │
                                                                    ▼
                                                                  Home
```

- With a destination (`next=`), for example a Co-planner Link, sign-in goes on to that
  destination after the profile step. "Try without signing up" is hidden
- Closing the sheet mid-way returns to the Events Page. What was answered stays as a Draft
  Event card
- A Visitor who already has an Event and taps "Create event" goes to the Save Event page
  with the reason "save to create another event" (a Visitor has at most one Event)

## 4. Art direction

- **The app's look, not the homepage's.** Use the app tokens (Heebo, the app radius scale,
  brand `#D23CC2`, violet `#7F5AF0`, ink `#1A0B2E`) and the soft brand wash already behind
  the takeover and save page as the page background. Light and dark both, as the Save Event
  page does with its `--kt-*` tokens
- **Modern onboarding structure**, as in the attached references: back button and a
  segmented progress bar at the top, an illustration filling the top part, a bold headline
  and one-line subtitle, the input, and a full-width pill CTA pinned to the bottom
- **Illustrations are light line-art in a soft four-color palette** (`#FBEFEF`, `#FFE2E2`,
  `#F5CBCB`, `#C5B3D3`): one object each, thin plum lines, fills inside the lines, a
  pale backdrop circle and nothing around it, no people (see section 9). In dark
  mode they sit on a rounded light "stage" (a soft card, about 24px radius, `--kt-card`),
  so their white areas and plum lines never sit on a dark page
- **One accent per screen.** The brand pink is the CTA, and nothing else competes with it.
  The illustrations stay in their own soft palette
- Motion: steps slide in the reading direction (RTL: new step enters from the left), the
  progress segment fills, and the illustration fades and scales in about 0.4s after the
  text. Respect `prefers-reduced-motion`

## 5. The sign-in screen

Replaces today's `/login` (`AuthTakeover`). It is built from the same parts as the Save Event
page, so the two read as one family.

**5.1 Choose (the front door).** Top half: the sign-in illustration (asset S1). Then:

- Headline: "כל האירוע שלכם, במקום אחד" ("Your whole event, in one place"). Subtitle:
  "אישורי הגעה, הושבה ותקציב, בלי אקסלים" ("RSVPs, seating and budget, without the
  spreadsheets")
- **Phone** - filled brand pill: "המשך עם וואטסאפ" ("Continue with WhatsApp", because the
  code arrives by WhatsApp, ADR 0043)
- **Google** - outlined pill with the Google mark: "המשך עם Google"
- The **Last-used badge** stays on whichever method this device last used (backlog 0029)
- **Try without signing up** - a text button under the two: "להתחיל בלי הרשמה". Hidden
  when the screen has a destination
- Footer: terms and privacy line, small
- When a Visitor holding an unsaved Event arrives here, the existing "signing in discards
  your event" warning stays above the buttons

**5.2 Phone.** Back, title "מה המספר שלכם?", phone input with the Israeli prefix, pinned CTA
"שלחו לי קוד". No illustration, so the keyboard has room.

**5.3 Code.** Back, "שלחנו קוד בוואטסאפ ל-{number}", the six-box code input as today, resend
link. It submits on the sixth digit.

**5.4 Profile (new accounts only).** Moved here from onboarding. Illustration P1, title
"נעים להכיר", name (required) and phone (optional, prefilled after phone sign-in), CTA
"ממשיכים". When the account is brand new and has no Event, the **Other-method prompt** sits
under the CTA ("נכנסתם עם Google. יש לכם כבר חשבון עם הטלפון?"), as it does today on
onboarding's first screen.

**Desktop:** a centered panel (about 440px) on the wash, with the illustration above the
buttons, not two columns. It should feel like the Save Event page.

## 6. The Events Page

A new page at `/app`, for anyone without a published Event, and reachable by everyone
from the event switcher ("כל האירועים", "All events").

> Superseded in the design: the Events Page sits in the app shell with the Event's navigation
> inert (ADR 0060), and the illustrations in section 9 were dropped from the build.

**Top bar** (slim, no sidebar or bottom tabs): Kululu lockup at the start. At the end:

- Owner: avatar / user menu (theme toggle and sign out inside, as today)
- Visitor with no Event: a "התחברות" ("Sign in") text button
- Visitor with an Event: the existing "Save your event" pill

**6.1 Empty state** (the first screen for everyone new). Centered: illustration E1, headline
"בואו ניצור את האירוע הראשון שלכם" ("Let's create your first event"), subtitle "כמה
שאלות קצרות, וכל השאר כבר מוכן" ("A few quick questions and everything else is ready"),
and a brand CTA "יצירת אירוע" ("Create event"). Below it, optionally, three quiet "what you'll
get" chips: RSVPs by WhatsApp, seating, budget. No greeting by name for a Visitor.
An Owner with a name may get "היי {first name}," above the headline.

**6.2 With Events.** Title "האירועים שלי" and a "+ אירוע חדש" button. Then one card per Event,
upcoming first and past ones after under a "עברו" ("Past") label. Each card shows the
event-type art (reuse `hero-{type}` thumbnails), title, date or "עדיין אין תאריך", venue,
a countdown chip ("עוד 42 ימים") and the RSVP progress line if any. Tapping the card opens
that Event's Home. On mobile the cards are a single column; on desktop, a 2-3 column grid.

**6.3 Draft Event card.** Same footprint, visibly unfinished: dashed border, a "לא הושלם"
("Unfinished") chip, whatever was answered so far (type, names), and a small segmented
progress bar showing how far it got. Its CTA is "ממשיכים מאיפה שעצרתם" ("Continue where you
left off"), which reopens the sheet at the first unanswered step. It always sits first.

**6.4 States to draw.** Owner empty, Visitor empty, Owner with one Event plus a Draft, Owner
with several (including past), Visitor with one Event (the "new event" control leads to the
save page), loading skeleton, dark mode.

## 7. The onboarding sheet

A full-screen sheet that slides up over the Events Page on mobile. On desktop it is a large
centered panel (about 560px wide, nearly full height) over the dimmed Events Page. Its URL is
`/app/new`, so a refresh reopens it.

**Anatomy (every step):**

1. Header row: back button (circle, as in the reference) at the start; close (X) at the
   end. On the first step, back is hidden and close remains
2. Segmented progress bar: **4 segments** (type, names, date, venue). The current segment is
   brand pink and wider, done segments are pink, the rest are faint. The payoff has no bar
3. Illustration area: about 40% of the height on a phone, and it shrinks or hides when the
   keyboard is open (names, venue search)
4. Headline (about 28px, bold) and subtitle (muted, one line)
5. The step's input
6. Pinned bottom: an optional quiet skip text button, then a **full-width brand pill "הבא"
   ("Next")**, disabled until the step has an answer. **No step advances by itself**
   anymore: picking highlights, and Next confirms

**The steps are the same as today's** (`messages/he.json` → `onboarding`; existing copy
stands unless noted):

| Step | Illustration | Headline / subtitle | Input | Skip |
|---|---|---|---|---|
| Type | T1 | "מה חוגגים?" / "נתאים לכם את השאר לפי סוג האירוע" | 2×2 selectable tiles: wedding, henna, bar mitzva, bat mitzva, each with a small line icon | - |
| Names | N1-N4 by type | "מי הזוג המאושר?" or "מי חוגג/ת?" / "כך יופיע על ההזמנה" | One or two name fields | - |
| Date | D1 | "מתי זה קורה?" / "תמיד אפשר לשנות" | Inline calendar / date field | "עדיין אין לנו תאריך" |
| Venue | V1 | "איפה חוגגים?" / "נשלח למוזמנים ניווט למקום" | Places search with suggestions | "עוד לא סגרנו מקום" |
| Payoff | F1-F4 by type | "{event title}" / "האירוע שלכם קיים, מעכשיו הכל מתחיל להסתדר" | One line: date · venue (or "התאריך עוד לפניכם") | - |

- The payoff CTA is "בואו נתחיל לתכנן", leading to Home. Add a short confetti burst on
  arrival. The CTA's pending state is "רגע אחד..."
- **No Event card** anywhere in the flow. The live card and the welcome-back screen are
  retired, and resuming a draft opens straight into its first unanswered step
- Closing (X) after the type step needs no confirmation: nothing is lost, and the draft card
  is waiting
- Errors stay inline under the input (for example a past date or a missing name), never as
  toasts

## 8. Copy rules

Hebrew, plural "you" (אתם), warm and short. Hyphens, never em dashes. No trailing periods
on single-line UI text. Never "אורח" for a Visitor.

## 9. Illustration prompts (SVG assets)

**Style block** - prepend to every prompt:

> Light, airy line-art spot illustration in a modern editorial style. **One object**,
> drawn with thin even strokes (2px at 500px, rounded caps). Color fills sit **exactly
> inside the outlines**: every fill has the same shape as the part it colors, never shifted
> or spilling past a line, and never a separate shape of its own. Some parts stay unfilled,
> showing white. Behind the object sits **one soft circle**, partly covered by the object.
> **Nothing else**: no floating accents, dots, triangles, dashes, sparkles, confetti or dot
> grids; no people, hands, faces, scenery or ground. Most of the canvas is white space.
> Use these colors and no others, as exact hex values. Fills come only from the four-color
> palette:
> - **mist `#FBEFEF`**: the backdrop circle
> - **petal `#FFE2E2`**: the main fills
> - **rose `#F5CBCB`**: one or two small, stronger fills, as the focal detail
> - **lavender `#C5B3D3`**: one secondary fill
>
> Outlines are **line plum `#4B3A63`**, the only color outside the palette, so the object
> still reads at small sizes.
>
> No black, no saturated magenta, no gradients, shadows or textures, no text, letters,
> numbers or logos. Transparent background, square `viewBox="0 0 500 500"`, with the object
> filling about 55% and at least 80px of empty margin. Fewer than 30 paths. Output clean,
> optimized SVG with grouped layers (`<g id="...">`) and no embedded raster images. No
> arrows or strong left-right cues, since the page is right to left.

| ID | File | Where | Object (petal fills unless noted, rose for the focal detail) |
|---|---|---|---|
| S1 | `onboarding/sign-in.svg` | Sign-in, choose | A sealed envelope, slightly tilted, flap open a little, with a rose heart seal |
| P1 | `onboarding/profile.svg` | Profile step | A blank name badge on a lanyard loop, a rose band across its top |
| E1 | `onboarding/events-empty.svg` | Events Page empty state | An open invitation card standing upright, blank inside, with a lavender "+" on its face |
| T1 | `onboarding/type.svg` | Type step | A gift box with the lid lifted slightly, a rose ribbon and bow |
| N1 | `onboarding/names-wedding.svg` | Names, wedding | Two interlocking rings, one with a rose stone |
| N2 | `onboarding/names-henna.svg` | Names, henna | A round henna bowl with a patterned rim and one lit candle, rose flame |
| N3 | `onboarding/names-bar-mitzva.svg` | Names, bar mitzva | A rolled Torah scroll on its two handles, rose on the handle tops |
| N4 | `onboarding/names-bat-mitzva.svg` | Names, bat mitzva | A flower crown, a thin ring with five small flowers, two of them rose |
| D1 | `onboarding/date.svg` | Date step | A tear-off calendar page with a rose header strip and one rose heart, no grid or numbers |
| V1 | `onboarding/venue.svg` | Venue step | A location pin with a rose inner circle |
| F1 | `onboarding/payoff-wedding.svg` | Payoff, wedding | Two champagne glasses touching in a toast, rose drink |
| F2 | `onboarding/payoff-henna.svg` | Payoff, henna | The henna bowl from N2, now with three lit candles, rose flames |
| F3 | `onboarding/payoff-bar-mitzva.svg` | Payoff, bar mitzva | The Torah scroll from N3, unrolled open, blank parchment |
| F4 | `onboarding/payoff-bat-mitzva.svg` | Payoff, bat mitzva | The flower crown from N4 with two lavender ribbon tails hanging from it |

All files go under `public/onboarding/`. Generate S1 first and use it as the reference image
for every later prompt, so the set stays consistent in line weight, proportion and the
four colors. After generating, check each SVG renders at 160px (small phone, keyboard open) without losing the
subject.

## 10. Out of scope

- The Save Event page (unchanged, ADR 0028), Home, and the event shell
- Marketing homepage layout. Only its CTAs' destination changes
- Anything about what a Visitor may do (ADR 0028)
- Identity linking between phone and Google accounts (backlog 0029)

## 11. Deliverables

Mobile (375×812) and desktop (1440×900), light and dark, for: sign-in choose, phone, code,
profile (with and without the Other-method prompt); the Events Page states in 6.4; every
onboarding step including the keyboard-open names and venue states, the skip states, and the
payoff; and the sheet's open and close transition. Use placeholder illustration boxes, labeled
by ID, until the SVGs exist.
