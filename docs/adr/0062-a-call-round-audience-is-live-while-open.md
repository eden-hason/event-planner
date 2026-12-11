# A Call Round's audience is live while it is open

Date: 2026-12-11

## Status

Accepted. Narrows the Stale Call Round from ADR 0004's world, where a round was expected to
be worked in one go, and removes it from the Signals.

## Context

A Call Round can hold hundreds of Guests, more than one Operator calls in a day. The round
itself already survived that: it stays open until Round Completion and every outcome is saved
the moment it is recorded, so an Operator could always leave and come back. What broke was
everything around it, which assumed a round is worked in one go:

- The audience was a snapshot taken at Start. A Guest who answered on WhatsApp the next day
  stayed on the list to call, and a Guest the Owner added the next day was never in it.
- The Overview's Call Rounds band lists rounds by their plan's date, so a round started
  yesterday fell off it this morning.
- The Stale Call Round Signal fired three days after Start, flagging a round that someone was
  still working through.

## Decision

A Call Round is one round however many days it runs. Stopping is leaving the page - there is
no paused state and no record of the days it was worked. A Guest is called at most once per
round: one who did not answer is done for that round and is tried in the next.

While the round is open, its audience is the Guests who match its target **now**, within the
Record Package and less the Dead Numbers and Wrong Persons, plus every Guest it has already
called:

- A Guest who comes to match the target joins the round, with no Operator act.
- A Guest not yet called who stops matching it - answered on their own - counts as done. The
  Operator sees them as "answered on their own"; the Owner's view of the round leaves them
  out, so its total shrinks.
- A Guest the round has called stays in it, whatever they do after.

Round Completion stops newcomers joining. A Guest the round never called who answered on
their own still counts as done after it.

An Event has at most one open Call Round. Start is refused until the last one is complete,
because a live audience needs one place for a new Guest to go.

An open round shows under today in the Overview's Call Rounds band until it is complete,
past the Event date too, so a forgotten round cannot leave the page. That makes the Stale
Call Round Signal redundant, and it is removed: there are three Signals.

## Considered options

- **Split a stopped round into a new one.** Rejected: it spends one of the two Call Rounds
  the Plan includes, and the Owner sees a round that is really the same work.
- **Record each day as a Sitting.** Rejected: nobody asked what was done on which day, and it
  is a table to keep for a history nobody reads.
- **An Operator pulls newcomers in by hand.** Rejected in favour of automatic: a round worked
  for a week should call the Guests the Owner added on day two without anyone remembering to.
- **Retry a Guest who did not answer on a later day of the same round.** Rejected: that is
  what the second Call Round is for.
- **Keep the Signal, measured from the last call.** Rejected: an open round carried to today
  is already in front of the Operator every morning.

## Consequences

The rows written at Start are no longer the round's audience - code and comments that call
them an immutable snapshot are wrong from here on. Every count that read their number as
"the round's size" - the Overview band, the Owner's results - must take the live audience
instead, or a round will report a total that disagrees with its own list.
