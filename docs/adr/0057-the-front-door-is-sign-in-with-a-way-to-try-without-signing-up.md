# The front door is sign-in, with a way to try without signing up

Date: 2026-11-18

## Status

Accepted. Amends ADR 0028: a Visitor is now created by choosing to try without signing up,
not by the first onboarding answer, and `/start` is no longer a public way in.

## Context

ADR 0028 put nothing in front of a newcomer. The homepage sent them to `/start`, the
onboarding takeover, with no session. Their first answer silently made them a Visitor. That
worked for people who wanted to try Kululu, but it never asked returning Owners who they
were. An Owner on a new device, or one following a homepage link, was dropped into "what are
you celebrating?" and had to notice a small "already have an account?" link. If they
answered instead, they built a second, throwaway Event that was discarded when they finally
signed in.

Onboarding is also moving inside the app (ADR 0058). Someone who tries Kululu now lands on
the **Events Page**, which needs a session before any question is answered.

## Decision

**Every way in meets one sign-in screen.** The homepage CTAs, `/login` and any signed-out
visit to the app all show the same screen. It has phone and Google sign-in and, below them,
a quieter **"Try without signing up"**. Phone is the filled primary, Google is outlined, and
the try-without control is a text button. The weighting nudges people toward an account, the
only kind that can send or be recovered, while keeping the quick way in one tap away.

**The tap makes the Visitor.** Choosing to try without signing up creates the anonymous
user then and there, and they land on an empty Events Page. It is still a deliberate act, so
a bounce or a crawler still leaves nothing behind. That was ADR 0028's reason for waiting for
the first answer. A Visitor may now exist with no Event. The 30-day idle purge already covers
them, since its activity check falls back to the user row.

**Not offered on the way to somewhere.** When the screen was reached on the way to a
destination (a Co-planner Link, or an Owner Message link into an Event), the try-without
control is hidden. A Visitor cannot join an Event and would land on an empty Events Page
instead of the Event they were heading for.

**`/start` stops being public.** It redirects to the sign-in screen when there is no
session, and to the Events Page when there is one. Creating an Event happens from the Events
Page (ADR 0058).

**The Visitor rules are otherwise unchanged.** They still plan freely and save to reach out,
still have at most one Event, and an Event still never moves to an account that already
exists.

## Alternatives rejected

**Keep the takeover as the front door and add sign-in to its first screen.** This is
today's design with a bigger link. Returning Owners still meet a question meant for someone
new.

**Make "try without signing up" the primary button.** This is closest to ADR 0028's "no form
at all", but it makes the account-less path the default. That path cannot send, is lost when
cookies are cleared, and cannot be found again from another device.

**Create the Visitor on the first answer, as before.** The Events Page would then need a
second mode with no session, and every part of it would have to handle having no user. The
deliberate tap already does the job that waiting for the first answer was doing.

## Consequences

Some people who would have tried Kululu through the no-form path will now stop at a sign-in
screen. That is the trade being made, and the sign-in-versus-try split at this screen is the
number to watch. Old `/start` links keep working through the redirect.
