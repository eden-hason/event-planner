# A Number Problem is proved, not guessed

Date: 2026-12-05

## Status

Accepted. Builds on backlog 0035 (guest phone reachability), which stays open for the
kosher-prefix flag. Adds two Call Outcomes, restoring in a narrower form the `wrong_number`
outcome removed on 2026-05-30 (`20260530000003`, no reason recorded).

## Context

Some guest numbers are bad: the Owner typed a wrong digit or picked the wrong contact, or the
line was disconnected. Today nothing names this. The Owner finds out by reading one
Schedule's results, and an Operator writes it into a call note.

Production, 2026-12-05, 2,197 calls:

- About 45 notes say the line is not connected or invalid ("מספר לא מחובר", "טעות במספר",
  "מספר לא תקין"). About 45 say the person does not know the couple ("לא מכיר אתכם",
  "לא יודע מי אתם"). All of them are recorded as `no_answer`.
- **Calls find dead numbers late.** Of the 21 guests a caller marked "not connected", 15 had
  already failed on WhatsApp with `131026` and 14 had a failed SMS, weeks before the call.
- **A wrong person cannot be found by any message or lookup.** Of the 36 "doesn't know us"
  guests, 33 got the WhatsApp delivered. The number is live, it is just someone else's.
- "מנוי אינו זמין" (8 guests) is a phone that is switched off, not a dead one: 7 had WhatsApp.
- An SMS failure carries no reason. ActiveTrail reports `errors=1` and nothing else, so a
  switched-off phone, a kosher line, a carrier spam filter and a disconnected number all look
  the same (backlog 0001).

## Decision

A **Number Problem** is one of three states of a guest's current number, each named by the
evidence that proves it:

| State | Proved by | Sending | Call Rounds |
|---|---|---|---|
| **Dead Number** | A call ending `not_connected`. Later, an HLR lookup answering absent (phase 2) | Not sent | Skipped |
| **Wrong Person** | A call ending `wrong_person` | Not sent | Skipped |
| **Unreachable by Message** | WhatsApp failed `131026` and SMS failed. On an Event that cannot send SMS, `131026` alone | Sent as usual | Listed first, marked |

- **Only evidence about the current number counts.** A guest has `phone_set_at`, the moment
  the number was last saved. Attempts, calls and lookups before it are about some other
  number, or about this one before the Owner looked at it again.
- **Editing the number is the only way out.** Saving the same number again counts as an
  edit: the Owner has looked at it and stands by it. There is no separate "the number is
  correct" button and no dismiss.
- **Derived, never stored.** Like a Signal or a Featured Action, the state is computed when
  it is read, by one database function that the send pipeline and every screen share. Nothing
  can drift, and nothing needs to be cleared.
- **Later proof that the number works clears it.** A call that ends confirmed or declined, a
  Delivered or Read attempt, or a reply (ADR 0057) after the evidence shows the number reaches
  the guest. Since Dead Numbers and Wrong People get no more sends or calls, in practice this
  clears Unreachable by Message.
- **Temporary failures never count:** no answer, voicemail, a phone switched off, and Meta's
  marketing cap (`130472`, `131049`).
- **Unreachable by Message is not "dead".** Messages do not reach the number, so the remedy
  is a call or another number, but the line may well be live. Sending carries on, because a
  phone that was off may be back on for the next Schedule.
- **Dead Number and Wrong Person stop sending.** A dead line wastes a WhatsApp and an SMS on
  every Schedule. A wrong person keeps receiving a stranger's invitation, and can answer the
  RSVP for the guest. Their Deliveries are Not sent, with the reason recorded.
- **Dead Numbers and Wrong People do not count toward the Record Package**, Reached or not.
  Kululu stops sending to them, so the Owner should not pay for them: their slot goes to the
  next guest in line, the way a record with no phone holds none (ADR 0033). Editing the
  number brings the record back into the count. A call moves the package line, which is
  accepted: only an Operator records these outcomes, so an Owner cannot use them to stretch
  the package. Unreachable by Message keeps counting, since sending carries on.
- **HLR confirms suspects only** (phase 2, after a trial on known numbers passes). When a
  number becomes Unreachable by Message, it gets one HLR lookup. Absent makes it a Dead
  Number; live leaves it Unreachable by Message. That is about 1% of numbers, so the cost is
  close to nothing.
- **Only the HLR answer crosses Events.** A lookup is a fact the network reports about a
  number, so it is cached by number for 30 days and reused by any Event. Delivery attempts
  and call outcomes are what one Owner's Event learned, and they stay inside it.
- **The Owner is told on Home.** A Featured Action, "N numbers need attention", ranked with
  the blocking warnings (ahead of setup), hands off to the guest list filtered to them.

## Alternatives rejected

- **Calls only.** The idea we started from: a "not connected" button for callers. It is
  needed, but on its own it is the latest possible signal. Most dead numbers had already
  failed both channels weeks before.
- **WhatsApp `131026` + SMS failed means dead.** The SMS failure has no reason, and kosher
  lines and switched-off phones fail the same way. Calling that "dead" and stopping sends
  would cut off guests whose number is right.
- **HLR on every number when it is added.** Catches dead lines before the Invitation, but
  costs a lookup per guest on every Event, while the Invitation finds nearly all of them a few
  minutes after it goes. It also says nothing about a wrong person or a kosher line.
- **A "the number is correct" override.** Chosen first, then dropped: re-saving the number is
  the same act with one less button, and it uses the same rule as a real fix.
- **One flat "bad number".** The fix differs: a dead number needs a new number, a wrong person
  usually a corrected digit or contact, an unreachable one a call.
- **A number-problem flag on the call log beside the outcome.** It could only go with
  `no_answer`, so it is the same choice as an outcome, with one more control.
- **Sharing every state across Events.** It would catch numbers from the moment they are
  added, but it shows one Owner's results to another.
- **Flagging kosher prefixes at entry.** Deferred to backlog 0035: 26% of in-range numbers do
  have WhatsApp, and the range list is unverified.
