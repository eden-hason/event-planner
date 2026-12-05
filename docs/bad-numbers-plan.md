# Number Problems - build plan

Vocabulary: **Number Problem**, **Dead Number**, **Wrong Person**, **Unreachable by Message**,
**Phone Lookup**, **Call Outcome**, **Featured Action** (see `CONTEXT.md`).
Decision: [`adr/0061-a-number-problem-is-proved-not-guessed.md`](adr/0061-a-number-problem-is-proved-not-guessed.md).
Background and evidence: [`backlog/0035-guest-phone-reachability.md`](backlog/0035-guest-phone-reachability.md).
Branch: `claude/grill-bad-numbers-handling-b8c7cc` (docs only so far).

Settled in a grilling session on 2026-12-05. Not built.

## Why

Guests' numbers go bad in two ways: the Owner typed or picked the wrong one, or the line is
disconnected. Today callers type "מספר לא מחובר" or "לא מכיר אתכם" into a note under
`no_answer`, the Owner never sees it, and every later Schedule keeps sending to the number.
The aim is to catch a bad number as early as the evidence allows and tell the Owner, on Home,
which guests need a new number or a call.

## The states

| State | Proved by (evidence since `phone_set_at`) | Sending | Call Round list |
|---|---|---|---|
| Dead Number | call `not_connected`; phase 2: Phone Lookup absent | Not sent, `dead_number` | hidden ("Skipped: N") |
| Wrong Person | call `wrong_person` | Not sent, `wrong_person` | hidden ("Skipped: N") |
| Unreachable by Message | WhatsApp `131026` and SMS failed; `131026` alone when SMS is never tried on the number (abroad, 0025) | as usual | first, marked |

If more than one applies, the most specific wins: Wrong Person, then Dead Number, then
Unreachable by Message. Later proof that the number works clears a state: a call that ends
confirmed or declined, a Delivered or Read attempt, or a reply (ADR 0057).

Never counted: `no_answer`, voicemail, a phone switched off, `130472`, `131049`.

## Phase 1 - no vendor

### 1. Migration (`YYYYMMDD000000_number_problems.sql`)

Check `origin/main` and the open PRs for the version first (parallel sessions collide).

- **`guests.phone_set_at timestamptz`**: when the number was last saved. Backfill
  `coalesce(phone_added_at, created_at)` where there is a phone. A trigger sets `now()` when
  `phone_number` changes, null when it is cleared. **Not `phone_added_at`**: that column keeps
  the guest's place in the Record Package and must not move on a change.
- **Re-saving the same number** cannot be seen by a trigger (any update looks the same).
  The guest edit action stamps `phone_set_at = now()` itself when the phone input was edited,
  even if the value ends up the same. The form tracks that with a flag set on any change to
  the phone input; React Hook Form's `dirtyFields` will not do, because it compares against
  the starting value.
- **`call_outcome`** gets `not_connected` and `wrong_person` (`alter type ... add value`, no
  rebuild needed). Neither touches `rsvp_status`.
- **`message_deliveries_not_sent_reason_check`** gets `dead_number` and `wrong_person`.
- **`public.guest_number_problem(guest_id)`** (or a set-returning form per Event, for lists):
  returns `dead_number`, `wrong_person`, `unreachable_by_message` or null, from
  `call_logs`, `message_delivery_attempts` (via `message_deliveries`) and, in phase 2,
  `phone_lookups`, counting only rows after `phone_set_at`. `stable`, `security invoker`, so
  RLS applies. This one function is the rule, and both sending and every screen call it.
- **Backfill call notes on upcoming Events only** (event date today or later): `no_answer`
  calls whose note matches the clear phrases become `not_connected` ("לא מחובר", "אינו
  מחובר", "מספר לא תקין") or `wrong_person` ("טעות במספר", "לא מכיר/ה אתכם", "לא יודע/ת מי
  אתם"). Notes are kept. Not "מנוי אינו זמין" (a phone that is off) and not "לא זמין". End with
  a guard that raises if the counts differ from the dry run.
- Verify with `npx supabase db reset`. Apply with `npm run db:push` from `main` after merge.

### 2. Sending

`src/features/schedules/services/render-deliveries.ts` (`prepareAudience`) decides who gets no
attempt. Add the two reasons next to `no_phone` and `outside_package`
(`NotSentReason` in `services/deliveries.ts`). The Owner's results and the Back Office labels
show them (`schedules/utils/schedule-results.ts`, `delivery-outcome.ts`,
`admin/utils/labels.ts`).

**Open:** a Dead Number or Wrong Person still has a phone, so under ADR 0033 it still counts
toward the Record Package and holds a place in it. Freeing that place would let a guest further
down get the messages, but it moves the package line whenever a call is logged. Not decided in
the grilling session; ask before building. The default is to leave the package rule alone.

### 3. Back Office calls

- `src/features/admin/components/calling-surface.tsx`: two more outcome buttons, "המספר לא
  מחובר" and "לא האדם הנכון". Writes go through `src/features/calls/actions/call-outcomes.ts`,
  which must not move the RSVP for them.
- `src/features/admin/queries/call-round.ts`: leave out Dead Number and Wrong Person, show them
  in a collapsed "דולגו: N" section, and list Unreachable by Message first with a marker.
- `src/features/calls/utils/outcome-presentation.ts` and `round-results.ts`: icons and counts
  for the two new outcomes, so the Owner's call results show them.

### 4. Owner

- **Featured Action `numbers`** in `src/features/home/utils/featured-actions.ts`: in
  `BLOCKING_TIER` after `package` and `planAsk`, eligible while the count is above 0, with no
  20-record gate. Label "N מספרים דורשים בדיקה". It opens `/guests?issue=numbers`
  (`guests/utils/guest-health.ts`, `parseGuestIssue`).
- **Guest row badge and drawer** (`guest-drawer.tsx`, the Communication tab): one line per
  state, saying what to do, with the phone field right there:
  - Dead Number - "המספר לא מחובר - כדאי לבדוק מספר אחר"
  - Wrong Person - "המספר שייך למישהו אחר - כדאי לבדוק ספרה או איש קשר"
  - Unreachable by Message - "הודעות לא מגיעות למספר הזה - כדאי להתקשר"
- No trailing periods, no em dashes (CLAUDE.md).

### 5. Tests

Pure tests beside the code, for the ranking (`featured-actions`), the issue parser, and the
presentation of the new outcomes. The state rule lives in SQL, so check it on `db reset` with
seed guests that cover each row of the table above, including "evidence before `phone_set_at`
is ignored" and "a later confirmed call clears it".

## HLR trial - in parallel, by hand

Run about 70 numbers we already know the answer for through hlr-lookups.com (the Owner's
account):

- the 21 guests callers noted as not connected
- about 25 known good (WhatsApp delivered in the last month)
- about 21 Unreachable by Message, which includes the likely kosher lines

**Passes if** it calls at least 80% of the known-dead absent, and fewer than 5% of the known
good. Also record the price per lookup to Israel, how fast it answers, and which carriers give
no answer. Write the result into backlog 0035.

## Phase 2 - only if the trial passes

- **`phone_lookups`** (`phone_number`, `status` live / absent / unknown, `ported`, `raw jsonb`,
  `looked_up_at`): keyed by number, not by guest, read by any Event for 30 days. Service role
  only. Needs a Visitor decision: close it with `is_visitor()` (it costs money).
- **Trigger point:** when a guest becomes Unreachable by Message - in practice when the SMS
  poll (`poll-sms-status.ts`) records a failure after a `131026` - queue one lookup unless a
  fresh one exists. A service in `src/features/guests/services/` (or `schedules/services/`),
  taking the client as a parameter.
- `guest_number_problem` reads it: absent makes a Dead Number; live leaves Unreachable by
  Message.
- Vendor key in env, never in the client bundle.

## Out of scope

- Kosher-prefix flag: backlog 0035, option 2.
- Spotting "wrong number" in a guest's typed WhatsApp reply: too fuzzy.
- Re-sending the missed message after a fix: blocked by backlog 0039. A fixed guest gets the
  next Schedule.
- An Operator Signal for Number Problems: the Call Round list is where Operators act on them.
