# Events are created from the Events Page

Date: 2026-11-18

## Status

Accepted. Amends ADR 0003: a Draft Event no longer forces its creator back into onboarding;
it waits as an unfinished card on the Events Page.

## Context

Until now `/app` was a router, not a page. It sent a Draft Event's creator into the
onboarding takeover, sent anyone with an Event to that Event's Home, and sent everyone else
to `/start`. The app shell existed only inside an Event. Someone with no Event never saw the
app at all: they went from the homepage to a full-bleed takeover, and only met the workspace
after publishing.

We want onboarding to feel like part of the app. Someone new should arrive somewhere that
is plainly Kululu, see that they have nothing yet, and create their first Event from there.

## Decision

**There is an account-level Events Page** (see `CONTEXT.md`). It lists the person's
published Events and any Draft Event, or welcomes someone with nothing yet to create their
first. It sits inside the app shell like every other page - sidebar on desktop, bottom tabs
on a phone - but with no Event behind it, so the Event's navigation is shown inert and the
switcher reads "Events". The page's title row carries its one action: "New event", "Sign in"
for a Visitor with nothing yet, or "Save your event" for a Visitor who has one.

**`/app` lands there only when there is no published Event.** Anyone with one still goes to
their last Event's Home, as before. Nearly every Owner has one Event, and an extra tap on
every visit buys them nothing. The Events Page is reachable from the event switcher ("All
events") for everyone.

**A Draft Event waits on the Events Page.** It shows as an unfinished card, and choosing it
reopens onboarding at the first unanswered step. Being sent back into the takeover on
arrival, and its "welcome back" screen, are retired. The card says the same thing without
taking the app away from them. A Draft Event still cannot be opened as a workspace. ADR
0003's rule that finishing creation is the only way out of the state still holds.

**Onboarding is a full-screen sheet over the Events Page**, at a URL of its own
(`/app/new`), so that refreshing or resuming lands back in it. Closing it returns to the
Events Page, and anything already answered stays as the Draft Event. Its steps are the same
as before: type, names, date, venue, then the payoff.

**Profile questions move to the end of sign-in.** A new account answers name and phone once,
right after signing in, whether it is heading to the Events Page or joining an Event through
a Co-planner Link. Onboarding is then only about the Event. The Other-method prompt (backlog
0029) moves with it, because that is the first screen a brand-new account sees.

## Alternatives rejected

**Always land on the Events Page.** This is the usual multi-project pattern, but it adds a
tap for the many Owners with one Event.

**A slim top bar of its own, with no sidebar or bottom tabs.** This was the first decision,
on the grounds that the shell's navigation belongs to an Event. It was reversed when the page
was designed: the inert shell makes the page read as the same app someone will be working
in a minute later, and the navigation lights up the moment there is an Event to belong to.

**Show onboarding inside the page, with the top bar visible.** It looks the most in-app, but
on a phone the steps compete with the chrome, and the keyboard on the names step leaves too
little room.

**Keep the forced resume.** It guarantees the draft gets finished, but it is the takeover
reaching into the app from outside, which is exactly the seam this change removes.

## Consequences

`/app` becomes a page that can render, not only redirect. The shell is no longer only an
Event's: the Events Page renders it with no Event, so every part of it has to cope with
having none. Co-planners now see a profile step
they never saw before.
