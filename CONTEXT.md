# Context

The shared vocabulary for Kululu. This file is a glossary and nothing else - no
implementation details, no specs, no decisions. Decisions live in `docs/adr/`.

---

## Event

A single celebration being planned - a wedding, henna, bar/bat mitzvah, birthday or
corporate event. Everything else in the system hangs off exactly one Event.

A wedding is the archetype and the core market, but the model is not wedding-specific.

## Draft Event

An Event whose Owner or **Visitor** has started creating it but has not finished. It exists, and holds
whatever has been answered so far, but it is not yet a workspace: it does not appear in
the event switcher and it cannot be opened. On the **Events Page** it shows as unfinished,
and choosing it resumes creating it.

Resuming always picks up where they left off, never in a half-empty workspace.
A Draft Event becomes an Event proper the moment creation is completed - there is no
other way out of the state, and no partial access along the way.

## Visitor

Someone using Kululu without an account, having chosen to try it without signing up. A
Visitor may have no Event yet, and at most one, which they can plan freely, but nothing
they do reaches anyone outside Kululu until they **save** it.

**Saving** is a Visitor creating an account, which makes them the Event's Owner. A Visitor
who signs in to an account that already exists, or who never saves, is forgotten along
with their Event.
_Avoid_: anonymous user, anonymous Owner, guest (a **Guest** is invited to an Event)

## Events Page

The page listing everything someone is planning: their Events, and any **Draft Event**
waiting to be finished. Someone with nothing yet is welcomed here to create their first.
It belongs to the person, not to an Event - unlike **Home**, which is one Event's page.
_Avoid_: dashboard, my events list

## Sign-in Method

How someone proves who they are: a code sent by WhatsApp to their phone, or Google. Each
method is its own account. Signing in with the other method does not find the Event - it
opens a second, empty account.

The **Last-used Method** is the one this device signed in with most recently. It belongs to
the device, not to the person, so a new device has none.

## Couple

The people planning the wedding. The buyer and the primary user. Used in
market/positioning language, not as a system entity - in the system they are simply the
Event's **Owner** and their co-planner.

Never "partner" for the other half of the Couple - **Partner** is a referring business.

## Guest

A person invited to the Event. Distinct from a **Guest Record** (below): one Guest Record
may represent several Guests.

## Guest Record

**The unit of billing.** One row in the guest list, which may cover more than one Guest -
a family of five arriving as one entry is one Guest Record with an amount of five.
Only a Guest Record that can be sent to - it has a phone number, or was already Reached -
counts against the **Record Package**.
For seating, every Guest it covers stays together at one Table; a Guest Record is never
split across Tables.

Kululu is priced per Guest Record, not per Guest. Say "guest record" whenever the
quantity being counted is billable; say "guest" when talking about human beings attending.

Both the Owner and an **Operator** can create and delete Guest Records. Because the row
is the billing unit, either act can change whether the list still fits its **Record
Package** - except that deleting a Reached Guest Record never gives its place back.

Deleting a Guest Record deletes its Deliveries and Call Outcomes with it. There is no
archive and no restoring it later.

## Seating Plan

An Event's arrangement of Guest Records among Tables and of those Tables relative to one
another. It is an operational layout, not a measured venue blueprint. Confirmed and
pending Guest Records may participate; declined Guest Records do not.

_Avoid_: Seating chart, floor plan

## Complete Seating Plan

A Seating Plan in which every confirmed Guest Record has a Table Assignment. Pending
Guest Records do not determine completion, even when they remain unassigned.

## Table

A destination in a Seating Plan with an Event-unique positive integer number and an
optional descriptive label. Its capacity is a hard maximum: the total number of Guests
covered by its Table Assignments can never exceed it, and Guest Records are assigned to
it as indivisible groups. Table number is also its canonical order within the Event.

## Table Assignment

The placement of one confirmed or pending Guest Record at one Table. It ends immediately
when that Guest Record declines or its Table is deleted, and is not restored automatically.

## RSVP

A Guest's answer to the invitation: yes, no, or maybe. The RSVP is the state; the act of
collecting it is an **Ask** - an Invitation or a Follow-up (see Schedule Type).

A confirmed RSVP carries how many Guests are coming and their **Special Meals**. How many
are coming may differ from how many the Guest Record was invited for, fewer or more; the Owner sees a
Guest's own change flagged. It can be changed by the Guest until the **RSVP Cutoff**. An Owner who
changes it is overriding the Guest, and the RSVP becomes the Owner's.

## RSVP Source

Who gave an RSVP: the Guest themselves (in a Confirmation Conversation or on the RSVP
page), an Operator during a Call Round, or someone editing the guest list. Only the latest
answer's source is kept - an RSVP has one source, not a history.

_Avoid_: Answer channel, response method

## RSVP Cutoff

The end of the Event day. Until then a Guest may change their RSVP, in the chat or on the
RSVP page. After it, only the Owner or an Operator can.

## Confirmation Conversation

The guided exchange in WhatsApp that collects an RSVP without leaving the chat. It starts
when a Guest taps "Coming" or "Not coming" on an **Ask**, and continues
with Kululu asking how many are coming (typed, never showing the invited amount), about
Special Meals and, when the Owner asks it, the **Transportation Question**, then closes with a
summary the Guest can reopen to change their answer.

Every answer counts the moment it is given. A Guest who taps "Coming" and stops there is
confirmed; the conversation being unfinished does not make the RSVP incomplete.

A Confirmation Conversation is not a Schedule and its messages are not Deliveries: the
Guest started it, it is never billed, and the **Send Window** does not apply to it.

"Maybe" is never given in a Confirmation Conversation. A Guest who does not know yet simply
does not answer, and stays in the audience for the next Follow-up.

## Special Meal

A meal other than the standard one, of a type the Owner has switched on for the Event
(vegetarian, vegan, gluten-free, strictly kosher). Counted per type within a Guest Record:
a family of five may need one vegan and one gluten-free meal. The number of Special Meals
never exceeds the number of Guests confirmed.

## Transportation Question

An optional question the Owner switches on for the Event: does a confirmed Guest Record want
transportation to the Event, yes or no. Asked after Special Meals, in the Confirmation
Conversation (a yes / no question) and on the RSVP page (an opt-in checkbox; submitting the
page with it unticked is a "no"), and by an Operator on a Call Round, once the Guest Record is
confirmed. Unanswered is its own state, never a "no": a Guest who
stops the conversation before it, or one confirmed some other way. A Guest Record that
declines goes back to unanswered.

The Owner may change its **Question Wording**, never its subject: it is always about
transportation to the Event, and its answers are always yes or no.

## Transportation Group

The WhatsApp group an Owner runs for the Guests riding the transportation. A Guest Record
whose answer to the Transportation Question is yes is invited to join it, whoever gave the
answer - shown where the Guest next looks at their RSVP, never sent on its own. Kululu only
points to the group; who is in it is the Owner's business in WhatsApp.

_Avoid_: shuttle group, group link, WA link

## Question Wording

What a Guest is asked, in the words the Guest reads - as opposed to the short name the
Owner and Operators see it by in the guest list ("הסעה"). Kululu has its own wording for
each question; an Owner may write theirs instead, and an Owner's wording left blank is
none, so Kululu's is asked.

_Avoid_: label, question label, prompt, question text, Kululu Wording (that is a
Schedule's text)

## Occasion Phrase

How an Event is named inside a message sent for it - "חתונה של נועה ודורון", "בר המצווה
של רועי" - derived from its type and hosts, and read after "you are invited to". It is what
lets one Template speak for every kind of Event.

An Event with no hosts named has no Occasion Phrase, and a message that needs one is not
sent. It is never stood in for by the Event's title.

## Outreach Item

A deliberate attempt to reach Guests about the Event. There are exactly two kinds: a
**Schedule** and a **Call Round**. This is the unit the schedules page lists, and the
only term that covers both.

Use it only where both kinds are genuinely in play. A Schedule is not "an outreach item"
in ordinary conversation - it is a Schedule.

## Schedule

A planned outbound message send for an Event - who it goes to, over which channel, and
when. Schedules are the mechanism behind every message a Guest receives.

A Schedule always carries a Template; a Call Round carries none. Where
the two must be spoken of together, the word is **Outreach Item**.

## Message Plan

The set of message Schedules an Event is seeded with, and the rules its messages follow.
An Event is on exactly one:

- the **Message Plan** (the current one) - an Invitation that asks, two Follow-ups, one
  Event Reminder and a Thank You, each sent in its **Kululu Wording** or as a **Personal
  Message**
- the **Classic Message Plan** - an Initial Invitation that does not ask, Confirmation
  rounds, an Event Reminder and a Thank You, with Variants, the older Personal Message,
  Bespoke Templates and Advance Reminders

Which one an Event is on is a fact about the Event, not about when it was created. An
Operator may move an Event from the Classic Message Plan to the current one while none of
its Schedules has been sent. The move is one way and starts the plan over: every unsent
Schedule is replaced by the current plan's own, undated where the Owner dates them, and
whatever the Owner had chosen on the old ones is not carried. An Event that has sent
anything finishes on the plan it started on.

The bare word **Plan** is the billing term (what the Guest Records were bought for), never
this.

_Avoid_: V1, V2, old system, new system, schedules version

## Schedule Type

The stage of the message lifecycle a Schedule belongs to. On the current **Message Plan**
there are exactly four, in order:

1. **Invitation** - the invitation itself, and the first **Ask**: it carries the RSVP
   buttons
2. **Follow-up** - a repeat Ask, to the Guests who have not answered yet
3. **Event Reminder** - the Event's details for the Guests who are coming
4. **Thank You** (`post_event`) - sent the day after the Event, or on Sunday when the day
   after is Shabbat; only its hour moves

An **Ask** is an Invitation or a Follow-up: a message a Guest answers from. The Invitation
is always the first Ask; there is no Invitation that does not ask. A Guest who has answered
is never sent a Follow-up - changing an answer is done from the RSVP link.

"Reminder" without qualification means the Event Reminder, never a Follow-up. An Event has
exactly one. It may be sent on the Event day or on any day before it, and its wording
follows the day it is sent: sent on the Event day it speaks of "today", sent earlier it
names the Event's weekday and date. Which wording a Guest gets is never chosen, only the
day is.

A fifth Schedule Type, the **Save the Date**, comes before the Invitation when an Event has
one. No Event is seeded with it.

_Avoid_: Confirmation (for either stage - the Invitation asks too), Initial Invitation,
Advance Reminder, day-before reminder, chase-up

## Save the Date

A message telling Guests that the Event is coming and when, sent before the **Invitation**.
It is not an **Ask**: it carries no RSVP buttons, nothing is answered from it, and no
Follow-up chases it. Asking stays the Invitation's job, so the Invitation is still the first
Ask and still always asks.

On the current **Message Plan** it is a Schedule Type of its own, never seeded: an Operator
adds it as an **Extra Schedule**, and from then on the Owner dates and writes it like any
other Schedule. An Event has at most one, and it always comes before the Invitation: it can
be added only while the Invitation is unsent, it cannot be dated after the Invitation, and
it expires if the Invitation goes out first. On the Classic Message Plan the same role was
played by the non-asking Initial Invitation.

It goes to every Guest who has not declined. Its Kululu Wording names the Event and its
date, never the venue, even when one is set: an Owner who wants the venue says so in a
Personal Message. It carries its own image or video, apart from the Event's invitation
image and video, and one button that adds the Event to the Guest's calendar.

_Avoid_: Initial Invitation (the Classic Schedule Type), pre-invitation, announcement,
teaser

## Save the Date Video

A short vertical video with a couple's names and wedding date, made to order by Kululu in one
of a few fixed styles and sold on its own page under the name **Kululu Moments**. It is a
product a couple buys, with or without an Event on Kululu, and they share it themselves. An
order is a WhatsApp message to Kululu's team, and is stored once the team makes its
**Delivery Page**.

It is not a **Save the Date**, which is a message Kululu sends to an Event's Guests. In code
it lives under `moments`, never `save-the-date`.

_Avoid_: Save the Date (for the video), invitation video, Moments (for a single video)

## Delivery Page

The private page of one **Save the Date Video**, opened by a link only its couple gets. It is
**in progress** from payment until the video is **published**, and from then on it is where
they watch and download it, with music and without. A correction replaces the files behind
the same link. A link that is **turned off** looks the same as one that never existed.

It has nothing to do with a **Delivery**, which is a message to a Guest.

_Avoid_: order page, result page, download link

## Message Media

The image or video a message on the current **Message Plan** carries above its text,
chosen and uploaded on that message's own Schedule. The **Invitation** carries the Event's
invitation image or video, the same artwork the RSVP page and Home show. A **Follow-up**
carries the invitation image, an image of its own, or nothing, never a video. A **Save the
Date** carries its own image or video. The Reminder and the Thank You carry none.

Once the Invitation is sent, the Event's invitation image and video no longer change.

_Avoid_: attachment (the column), header (Meta's word for where it sits), invitation media
(for a Follow-up's own image)

## Due Time

The single moment a Schedule asks to be sent at. It is authored as Israel wall clock - an
Operator or the Owner picks "10:00" - and stored as one instant. There is no separate date
and time: a Schedule holding two answers to "when" will eventually give the wrong one.

A Due Time is a request, not a promise. What becomes of it is decided by the **Send
Window**.

A Schedule may have no Due Time yet - see **Undated Schedule**. It never has more than one.

## Undated Schedule

A Schedule that has no **Due Time** because the Owner has not chosen one. It is never sent:
an Undated Schedule is not late, not held and not expired, it simply has not been asked
for.

Asks - the Invitation and the Follow-ups - begin undated: when to invite and when to ask
again is the Owner's call, and Kululu does not guess it. The Event Reminder and the Thank
You begin with a Due Time Kululu proposes, relative to the Event date, which the Owner may
change. Call plans are proposed a date too: a person starts them, so a proposed date can
never reach a Guest by itself.

Undated is a starting state, not a switch. Once dated, a Schedule can be re-dated but not
made undated again; deciding not to send is turning the Schedule off, which is a different
thing from not having decided yet.

An Owner dates a Schedule only once their Event can send. Until then the Schedule is
locked, dated or not.

While an Event that can send has none of its Asks dated or sent, the Owner is offered a **Featured Action** to date one, and within 21 days of the
Event an Operator sees a **No Ask Planned** Signal. Dating any one of them clears both.

## Send Window

The hours in which Kululu may put a message in front of a Guest: 09:00 to 21:00 Israel
time, every day of the week, weekends included.

A Schedule whose **Due Time** falls outside the Send Window is held - it waits for the
window to open and goes then. It is never sent late at night, and never dropped merely for
having been due at the wrong hour.

The window is judged when the message would go out, not when the Schedule was written.
That is what makes it cover the case it exists for: Kululu being unavailable all evening
and returning at midnight to a backlog of Schedules that all came due while it was away.

The Send Window governs Schedules sending by themselves. A **Catch-up Send** goes the
moment the Owner presses it, at any hour - the Owner chose the hour, not Kululu. So does
an Operator's send-now of a whole Schedule from the Back Office, for the same reason.

## Expired Schedule

A Schedule that will never be sent, because sending it now would be wrong rather than
merely late. Two things expire one: its Event has already happened - except a Thank You,
which is meant to land afterwards - or its **Due Time** is more than 48 hours past.

An expiry is recorded with its reason and shown to an Operator. A Schedule that quietly
stops mattering is the failure this replaces.

## Interrupted Dispatch

A Schedule the Dispatcher claimed but never finished queueing - the run died partway, so
part of the audience got the message and the rest got nothing. Recognised by a claim with no
`dispatched` row in the dispatch log, and resumed for the Guests who were never attempted,
never re-sent to the ones who were.

## Catch-up Send

The Owner sending one Guest the latest message that already went out without them - because
the Guest Record was added after it, or had no usable phone number when it went. It gives
that Guest their **Delivery** for the Schedule; the Schedule itself stays sent and
unchanged, and its results count the Guest like any other. Nothing new is billed: the
Schedule's **Entitlement** was spent when it sent, though the Guest Record must still fit
the **Record Package**.

Only one Schedule is offered: the latest **Ask** that went out - the Invitation, or once a
Follow-up has gone, the latest Follow-up. An Event Reminder or Thank You is never caught
up on, so once one has gone out the offer stays on the last Ask. Whatever is still
planned reaches the Guest by itself, since a Schedule's audience is decided when it sends.

It is offered only to a Guest still in that Schedule's audience whose Delivery for it is
missing or Not sent. A Failed Delivery is not caught up: a Guest-level failure would fail
again, and an SMS Fallback is an Operator's to launch.

It is offered until the **RSVP Cutoff**, and sent when pressed, at any hour - the **Send
Window** does not apply to it.

An Operator makes the same send from the Back Office, for up to ten Guest Records at a time.

_Avoid_: Top-up (a billing term), late-guest send, resend

## Kululu Wording

The one fixed text Kululu writes for a Schedule Type, shared by every kind of Event - the
**Occasion Phrase** is what makes it read right for a wedding or a bar mitzva. A Schedule
sends its Kululu Wording unless the Owner writes a **Personal Message**. There is no other
choice: one stage has one Kululu Wording.

_Avoid_: Variant, tone, default template, hard-coded template

## Variant

Retired. A tone of Kululu's wording (warm, formal, playful) that an Owner picked from.
Events on the **Classic Message Plan** still send theirs; no Event on the current one
has one.

## Personal Message

A Schedule's message written entirely by the Owner, from a blank page, set inside the
stage's **Wrapper**. The Owner may write in **Message Fields** - the hosts, the date, the
venue, the Guest's own name - which Kululu fills in when the message is sent. What the
message says, and whether it gives the date or the place at all, is the Owner's call alone.

It is the alternative to the **Kululu Wording**, and it changes only the words: the stage's
attachment and buttons are the same whichever is sent. Its text belongs to the one Schedule
it is written on - two Follow-ups have two texts. A Personal Message left blank is no
Personal Message: the Schedule sends its Kululu Wording.

On the **Classic Message Plan**, a Personal Message is the older form: one
paragraph inside a frame that carries the date and place.

_Avoid_: free text, free form, custom message, note, Owner Message (that is Kululu writing
to the Owner)

## Wrapper

The fixed text Kululu puts around a **Personal Message**: one line before it that names the
stage ("הזמנה לאירוע") and one line after it that leads to the buttons ("נשמח לדעת אם
תגיעו"). It is the least Kululu may add and still have WhatsApp accept the message, and it
never speaks for the Owner. The Event Reminder's Wrapper reads the same on any day.

## Message Field

A fact a **Personal Message** names by reference rather than by value - the hosts, the
Occasion Phrase, the Event's date, venue and times, the Guest's name, the Guest's table.
It is filled in when the message is sent, so a corrected venue or name is never sent stale.

The Guest's name is the Guest Record's name as written in the guest list. A table can be
named only in a sentence the Owner marks as the table sentence; a Guest with no table is
sent the message without that sentence.

_Avoid_: variable, placeholder, chip (those are the editor's, not the domain's)

## Bespoke Template

Not offered to the Owner on the current **Message Plan**, where an Operator may still set one by hand on an `initial_invitation` Schedule (a one-off re-send); Events on the Classic one keep theirs. A Template written for one Event only, and set on that Event's Schedule by Kululu rather
than chosen by the Owner. Its wording is fixed; the Owner neither picks it nor edits it,
and no other Event ever sees it.

A Bespoke Template is neither a **Variant** nor a **Personal Message**: a Variant is
Kululu's wording offered to every Event of a type, a Personal Message is the Owner's words,
and a Bespoke Template is wording made for this one Event. A Schedule carrying one shows
the Owner no message choice.
_Avoid_: custom template, private template, special template

## Template

The message a Schedule sends, as the Owner chooses and previews it: one Schedule Type, in
its **Kululu Wording** or as a **Personal Message**, in one language (on the Classic Message Plan, a
Variant or a Bespoke Template instead of the Kululu Wording). A Template carries no channel - it
is the editorial thing, not the sendable artifact.

The bare word "template" always means this. The visual skin of the guest-facing page is an
**Invitation Design**, never a template, even though Meta and the Owner-facing UI have both
used the word loosely in the past.

## Rendition

One channel's sendable form of a Template - its WhatsApp form or its SMS form. The
Rendition is where channel-specific shape lives: buttons and their captions and
destinations on WhatsApp, plain links on SMS.

Every Template has both a WhatsApp Rendition and an SMS Rendition. A Template missing
either is invalid and cannot be authored, because a Schedule that cannot fall back to SMS
is a Schedule some Guests can never be reached by.

The SMS Rendition says exactly what the WhatsApp one says, word for word, Wrapper
included; each button becomes a link line instead (the RSVP link on an Ask, navigation and
gift on the Event Reminder, gift on the Thank You). It is never written separately. What
an Ask attaches, the image or the video, an SMS Guest sees on the page its RSVP link
opens; what a Save the Date attaches, on the page its calendar link line opens. Events on the **Classic Message Plan** keep their separately written SMS text.

Which Rendition a Guest actually receives is a delivery matter, not an authoring one:
WhatsApp is always attempted first, and the SMS Rendition is what an **SMS Fallback**
sends.

## Invitation Design

The visual skin of the guest-facing invitation and RSVP page - its palette, type and
ornament. There is one, the same for every Event; Owners do not pick it.

Entirely separate from a **Template**: a Design decides how the page looks, a Template
decides what the message says. Neither constrains the other.

_Avoid_: Landing template, template (for the skin)

## Delivery

What one Schedule achieved for one Guest in its audience - the roll-up of every Delivery
Attempt made to that Guest for that Schedule. There is exactly one Delivery per Guest per
Schedule, and it is what the Owner sees.

A Delivery is in exactly one of five states:

- **Not sent** - the Guest was in the audience but no attempt was made (no usable phone
  number, outside the package, or a **Dead Number** or **Wrong Person**). Recorded, not
  merely counted.
- **Sent** - an attempt was accepted by the provider and has not yet been confirmed.
- **Delivered** - an attempt reached the Guest's phone.
- **Read** - a WhatsApp attempt was opened. SMS cannot reach this state.
- **Failed** - every attempt failed and nothing further is pending.

A Delivery takes the most advanced state any of its attempts reached - Read, then
Delivered, then Sent, then Failed. A later attempt that fails never takes back a Guest who
was already reached.

The channel that reached the Guest is an attribute of a Delivery ("delivered via SMS"),
never a state of its own.

A Guest is **Reached** by a Schedule when their Delivery is Delivered or Read, on either
channel. An SMS reports delivery by being asked: the SMS Poll reads ActiveTrail's report for
each Sent SMS, since there is no SMS webhook. Until it answers, an SMS is Sent - on its
way, like an unconfirmed WhatsApp. "Reached" is the word the Owner sees; the five states
are not.

_Avoid_: Delivery outcome (collides with Call Outcome), message status

## Delivery Attempt

One try at putting a Schedule's message in front of one Guest, over exactly one channel
(WhatsApp or SMS). A Delivery is made of one or more Delivery Attempts - a fallback, a
resend - and each keeps its own result; a later attempt never rewrites an earlier one.

An attempt is recorded before it is made, never after. An attempt whose outcome was never
learned - Kululu stopped between sending and hearing back - counts as failed for a
**System-level** reason and is never tried again, because WhatsApp offers no way to ask
whether a message already went out.

The Owner does not reason about attempts. Operators do.

## SMS Fallback

A further Delivery Attempt over SMS, made to Guests whose WhatsApp attempt for a Schedule
failed. It carries the same message intent and the same RSVP link as the WhatsApp attempt
it stands in for. It is part of what the Owner already paid for and is never billed on its
own.

Only a Delivery that failed for a **Guest-level Failure** and has had no SMS attempt is
eligible for an SMS Fallback. The one exception is an Operator retry: once every SMS
attempt on a Delivery has failed, the Back Office offers it again (ADR 0038). The automatic
Fallback never retries.

An SMS Fallback runs by itself once a Schedule has finished failing - every attempt
resolved and every retry exhausted - unless a **Fallback Freeze** holds it. An Operator may
also launch one by hand from the Back Office, for a Schedule's failed Deliveries in one
batch, and doing so overrides a Freeze. Nothing runs, by itself or by hand, for an Event
under an **SMS Fallback Opt-out**.

Not to be confused with a Schedule whose own channel is SMS: that is a first attempt, not a
fallback.

## Fallback Freeze

A Schedule's automatic **SMS Fallback** withheld because too much of its audience failed at
once - more than 30% of its attempts, and at least ten of them.

Two of the codes Kululu treats as **Guest-level Failures** are decisions WhatsApp makes
about Kululu's account rather than about any one Guest, so a single bad day can look like
hundreds of individually unreachable Guests. A Freeze stops Kululu buying hundreds of SMS
at the moment its WhatsApp account is in trouble, when fixing the account and resending on
WhatsApp may be the cheaper remedy.

A Freeze withholds only the automatic batch. An Operator who has read the failures and
decided to send anyway is the intended way past it.

## Marketing Cap Retry

A further WhatsApp attempt at an **Ask** that WhatsApp withheld under its marketing limits
- the per-user marketing cap or a marketing experiment holdout. Those decisions are about
the moment, not the number, so the Ask is tried again on WhatsApp twice, about 6 hours and
about 24 hours after it was withheld, before any **SMS Fallback**. A Guest who answers in
the meantime is sent nothing further.

The Owner sees the message as on its way while a retry is pending. Only an Ask is retried:
an Event Reminder or Thank You a day late is no use, so those fall back to SMS straight
away.

_Avoid_: resend (an Operator's action), retry ladder (the minutes-apart retry of a
throughput rejection)

## SMS Fallback Opt-out

An Event whose Owner asked that its Guests never be sent an **SMS Fallback** - typically
because the Guests are abroad, even where some keep an Israeli number. An Operator sets it
in the Back Office at the Owner's request, and may unset it.

Unlike a **Fallback Freeze**, it is the Owner's choice, not a cost control, so nothing
overrides it: neither the automatic batch nor an Operator's launch or retry sends while it
holds. A WhatsApp that does not reach a Guest is left to an Operator's **Hand Delivery**. The
Owner sees WhatsApp as the only channel; SMS is simply never mentioned.

It covers the Fallback only. A Schedule whose own channel is SMS is a deliberate first
attempt, not a fallback, and is outside it.

Once it is unset, the ordinary Fallback rules apply again, including to failures from while
it held.

_Avoid_: WhatsApp-only Event (it does not forbid every SMS), no-SMS mode

## Hand Delivery

A WhatsApp Delivery Attempt an Operator makes in person, from a Kululu team phone rather
than Kululu's own sending, recorded once they confirm the message reached the Guest. It is
the Operator's word, not a provider's report, so it is Delivered and never Read - like an
SMS it is left out of the seen rate - and the Guest counts as **Reached** like any other.
The Owner sees it as delivered by the Kululu team, after the failed attempts before it.

It is offered in the Back Office for any Failed Delivery, whatever the failure. The message
is the Schedule's **SMS Rendition**, links included, carrying the Delivery's own RSVP link.
A Schedule with none to render - a **Bespoke Template** written for WhatsApp alone - opens
the chat empty, and the Operator writes the message, with the Guest's RSVP link at hand.

Only the Operator's confirmation is recorded. Opening WhatsApp to send it records nothing,
because Kululu cannot see whether the message went. A Hand Delivery recorded by mistake is
withdrawn by erasing it - the one Delivery Attempt that can be erased - and the Delivery
falls back to Failed. An answer the Guest gave meanwhile stays theirs.

_Avoid_: manual delivery, manual send (a "manual" attempt is an Operator's resend through
Kululu's own WhatsApp)

## Reached by Reply

A message the Guest replied to - tapped its WhatsApp quick reply, answered quoting it (ADR 0057),
or answered on the Delivery's own RSVP link (ADR 0058) - so it reached them, whatever its provider
reported. A link answer is credited to the latest message of the Delivery sent before it. The
provider's report stays on the Delivery Attempt as it came; the reply sits beside it, and the
Delivery is Delivered from the reply's time. The Owner sees it as delivered because the guest
replied, with no failure before it.

A typed text that quotes nothing, and an answer on the RSVP page, prove nothing about the
message and do not count.

_Avoid_: delivered by RSVP, implicit delivery

## Guest-level Failure

A failed Delivery Attempt caused by the Guest's own number - it is not on WhatsApp, it is
invalid, WhatsApp is withholding messages from it, or the Guest has stopped WhatsApp
messages from Kululu. Another channel is the right remedy in every one of these cases.

## Number Problem

What is proved wrong with a Guest's current phone number (ADR 0061). It is one of three
states - **Dead Number**, **Wrong Person** or **Unreachable by Message** - or none. Only
evidence gathered since the number was last saved counts, and editing the number, even
saving the same one again, is the only way to clear it. Derived when read, never stored,
and never dismissed.

A Number Problem is about the number, not about one message: a single **Guest-level
Failure** is not one. Temporary failures never make one - no answer, voicemail, a phone
switched off, Meta's marketing cap.

On Home, the Owner sees them counted as "numbers that need attention".

_Avoid_: bad number, invalid number (that is a number that fails validation and cannot be
saved at all)

## Dead Number

A Guest's number that is not connected: a call ended `not_connected`, or (once HLR lookups
are in) the network reports the number absent. Kululu stops sending to it and leaves it out
of Call Rounds until the number is edited.

## Wrong Person

A Guest's number that works but belongs to someone else: a call ended `wrong_person`. Only a
human finds this - the message is delivered, and the line is live. Kululu stops sending to it
and leaves it out of Call Rounds until the number is edited.

## Unreachable by Message

A Guest's number that neither WhatsApp nor SMS reaches: WhatsApp failed `131026` and the SMS
failed too, or `131026` alone on an Event that cannot send SMS. It says messages do not
arrive, not that the line is dead - a kosher line or a switched-off phone looks the same.
Sending carries on, and Call Rounds list these Guests first: a call is how to reach them.

## Phone Lookup

An HLR query asking the mobile network whether a number is live, absent or ported. Made only
for a number that is already **Unreachable by Message**, to tell a **Dead Number** from a live
line. The one fact about a number shared across Events, kept for 30 days.

_Avoid_: HLR check, number validation

## System-level Failure

A failed Delivery Attempt caused by Kululu's side - a template no longer usable, a
restricted account, a throughput limit. It typically hits every Guest at once. Another
channel is the wrong remedy: the cause is fixed and the message resent on the same channel.

## Throughput Budget

How many messages per second WhatsApp will accept on Kululu's number. It is the constraint
that shapes how every Schedule is sent: one sender, one pace, shared by every Event at
once. Exceeding it produces **System-level Failures**.

Not the **Messaging Tier**. The two are confused easily and behave nothing alike.

## Messaging Tier

How many distinct Guests Kululu may open a conversation with in a rolling 24 hours. An
account-level ceiling counted in people rather than messages - a Guest messaged three times
in one day counts once.

## Call Round

A pass of **human phone calls** made by the Kululu team to Guests who have not responded
after the WhatsApp rounds. Operated from the admin back office, not by the Couple. Each
call's outcome is recorded against the Guest.

Two Call Rounds are included with every Event on the **WhatsApp + calls** Plan; an Event on
the WhatsApp Plan gets none. Call Rounds are a service Kululu performs,
not a feature the Couple operates - this distinction matters in all customer-facing copy.
The Owner watches a Call Round; they never run one.

A Call Round may be worked over several days. An Operator stops whenever they like and
comes back to the same round later - stopping is not an act and leaves no record, and the
round stays one round, one of the two the Plan includes, until **Round Completion**. An
Event has at most one open Call Round: the next cannot start until the last is complete.

Each Guest is called at most once per Call Round. A Guest who did not answer is done for
that round, however many days it runs, and is tried again in the next one.

A Call Round's audience is the Guests matching its target, and it keeps growing while the
round is open: a Guest who comes to match it later - added to the Event, say - joins the
round. A Guest not yet called who stops matching it - answered on their own - leaves the
calls still to make and counts as done. "Open" is the round's, not the day's.
_Avoid_: split round, session, sitting, pause (there is no paused round - only an open one)

## Call Outcome

How one Guest's call ended: no answer, confirmed, declined, not connected, or wrong person.
Confirmed and declined carry straight through to the Guest's RSVP. Not connected and wrong
person leave the RSVP alone and make the number a **Dead Number** or a **Wrong Person**.

Distinct from the RSVP itself: a Guest can be confirmed without any Call Outcome - by
answering on their own, by the Owner recording it, or by an Operator setting it directly
in the Back Office. A Call Outcome is one of several ways an RSVP arrives, not the
definition of one.

## Round Completion

The moment a Call Round is declared over by the Kululu operator running it. A deliberate
act, not a consequence of every Guest having been reached - a round can legitimately end
with Guests who never answered.

"Complete" describes the round, never the Guest. A Guest is confirmed or declined.

## Entitlement

The commercial standing of one Schedule: whether it may be sent, and on what basis. Every
Schedule carries exactly one - **Included** (covered by what the Owner paid at kick-off),
**Purchased** (bought on its own, after the fact) or **Granted** (given by an Operator as
good will, with a reason recorded against their name).

An Entitlement is spent when the Schedule sends, not when it is added. A Schedule added
and then removed before it goes out costs nothing, so exploring the timeline is always
free.

Distinct from the Event's billing status, which answers whether the Event may send *at
all*. Entitlement answers whether *this Schedule* may. Both must be satisfied.

## Added Schedule

A Schedule the Owner created beyond what their Event Type includes. It is the only kind
that is ever Purchased or Granted; an Included Schedule is neither.

## Owner

The Event's creator, and anyone who joined it through its **Co-planner Link**. Every Owner
has full access to everything on the Event, and an Event can have any number of them. A
spouse or co-planner invited to plan together is an Owner. The creator is still told apart:
they cannot be removed, and **Owner Messages** go to them.

Owner is the **only** collaborator role. There is no "viewer", "editor" or "Seating
Manager" - avoid that vocabulary, in the product and in marketing copy.

## Co-planner Link

The one link an Event has for bringing in co-planners. Whoever opens it and signs in, by
any sign-in method, becomes an Owner of that Event. It is not addressed to anyone: it
belongs to the Event, can be used by more than one person, and stays valid.
_Avoid_: invitation, invite link (clashes with the **Live Invite Preview Link** a Guest
sees), partner invitation (a **Partner** is a referring business)

## Owner Message

A message Kululu sends to the Owner who created the Event - a **Welcome** when the Event is
first paid, and a **Post-event** note the day after it. It is not a **Schedule**: it never reaches a Guest, the Owner does not plan
or choose it, and it does not count against the **Record Package**.

Distinct from a **Thank You**, which is the Owner thanking their Guests. An Owner Message
is Kululu speaking to the Owner.
_Avoid_: utility message (Meta's name for a WhatsApp template category), notification

## Back Office

The internal application Kululu staff use to run the business, served under `/admin` on its
own subdomain. It is not part of the product the Couple sees and is never spoken of as if it
were.

The Back Office does three jobs: **Overview** (the state of the business right now),
**Operations** (acting on a single Event - Call Rounds, manual sends), and **Configuration**
(the catalogs that decide what the product generates).

"Dashboard" is loose conversational shorthand for the Back Office. It is not a defined term
and should not appear in routes, code, or copy.

## Operator

A member of Kululu staff working in the Back Office. The Operator runs Call Rounds, sends
messages by hand, watches for things going wrong, and maintains the guest list - correcting
a Guest Record, and adding or deleting one.

An Operator changing a guest is Kululu acting as itself. An Operator who needs the *Owner*
to be the author of a change impersonates instead.

Distinct from an **Owner**: an Owner plans their own Event, an Operator works across every
Event. An Operator may impersonate an Owner to see exactly what they see, but the two roles
never merge - impersonation is a lens, not a change of identity.

## Signal

A condition, derived at read time, that an Operator should look at. There are exactly three:
an **Overdue Schedule**, a **Failed Delivery**, and **No Ask
Planned** (an Event that can send, 21 days or less away, with no **Ask** dated or
sent - see **Undated Schedule**).

A Signal is never stored. There is no signals table and no row to mark as read: a Signal
exists exactly as long as the condition producing it is true, and vanishes when the
underlying situation resolves. Nothing is pushed, nothing is emailed, and nothing records
whether an Operator saw it. A Signal is therefore not a notification, and not an alert.

A **Failed Delivery** Signal holds while an Event has Failed Deliveries an Operator can still
act on - those with no SMS attempt yet. A Guest unreachable on both channels no longer
raises it.

## Heartbeat

Kululu's own answer to whether it is still sending. It is checked from outside, by
something that is not Kululu, and reaches a person by whatever means that thing uses.

A Heartbeat is deliberately not a **Signal**. A Signal says an Operator should look at an
Event; a Heartbeat says the machinery that produces Signals has stopped - which nothing
derived at read time can report, because the reason nobody noticed is that nobody was
reading.

## Overview

The Back Office home page. It answers one question - what needs an Operator's attention right
now - and carries business counts only as context for that answer, never as the point of the
page.

## Home

The Owner-facing landing page for a single Event - the page previously called
"dashboard" in code and casually "control panel." It orients the Owner in one glance
(see **Hero**) and surfaces what to do next (see **Featured Action**), on top of the
Event's ongoing activity and stats.

_Avoid_: Dashboard, Control Panel - both are retired names for this page.

## Hero

The top-of-page block on Home that fuses the Event's identity (title, date, location,
illustration) with its single most urgent live number - the countdown to the Event -
and a secondary RSVP-progress line. Purely decorative art (illustration, confetti); it
carries no interactive controls of its own.

## Featured Action

A specific, actionable suggestion offered to the Owner on Home. Each Featured Action is
backed by a real capability and an eligibility rule evaluated from the Event's current
state - it appears only while its rule is true, the same way a **Signal** exists only
while its condition holds.

An unfinished setup step (completing details, adding guests, forming groups, uploading
an invitation image, inviting a collaborator) is a Featured Action like any other -
there is no separate "onboarding checklist" concept standing apart from it.

Like a Signal, a Featured Action is never stored and cannot be dismissed: it disappears
only because its eligibility rule turned false, never because the Owner hid it. There is
no per-Owner "seen" or "snoozed" state to track.

Up to four are shown. The **Test Message** comes first whenever it is offered, ahead of
everything else. Next come the warnings that Guests are missing messages - a list over its
**Record Package**, no **Ask** planned, numbers with a **Number Problem** - ahead of setup.
The rest are drawn from three tiers in priority order - every unfinished setup
step first, then the **Guest List Health Check**, then discovery (seating, digital gifting,
**Live Invite Preview Link**, budget). After setup, each tier
contributes its top eligible action before the rest fill in tier order, with "add a
guest", "ask the assistant" and "view the guest list" filling any slot left over.

A fact the system records for its own reasons can still retire an action - a Test
Message the viewer has already received, for one. That is a rule turning false, not a
dismissal.

## Test Message

A copy of the Event's confirmation, sent by WhatsApp to the Owner's own phone instead of
any Guest's, so the Owner can see and try exactly what a Guest will receive before it goes
out. It is the Event's earliest **Ask** that has not gone out yet, in its own wording (its
**Kululu Wording** or **Personal Message**). It is always a WhatsApp message, even when
that Schedule would reach Guests by SMS. It goes to the viewer's own profile phone or, when
the profile has none, to a number they type for that one send, which is not saved.

It is interactive. The Owner can answer it the way a Guest would, and the whole
Confirmation Conversation plays out on their phone. When it ends, Kululu adds a line of its
own to say it was a test. Sending one, or answering it, has no effect on any Guest's RSVP or
delivery history: it is not a Delivery, nothing the Owner answers is recorded, and its RSVP
link opens the **Live Invite Preview Link** rather than any Guest's page.

Every Owner is offered one, paid or not. A **Visitor** is offered one too, but taking it
means saving the Event first. It is offered only while one can actually go out: the Event
has an Ask left to send and the names it is sent in.

An Event gets three accepted Test Messages for its whole life, across all its Owners, and
an account gets three across all its Events. Each viewer is offered one per Event until
they have received it.

## Install Card

An offer on Home to add Kululu to the phone's home screen, so it opens like an app. It is
not a **Featured Action**: it rides above them and takes none of their slots, and unlike
them it can be dismissed - because being installed is a fact about the device, not about
the Event or the Owner, the dismissal belongs to that device too.

A **Visitor** is never offered one; the offer starts once the Event is saved.

_Avoid_: Install Prompt (that is the browser's own dialog, which the card may open), PWA
banner

## Guest List Health Check

A read-only scan of the Guest list for likely data problems - duplicate Guest Records and
Guest Records missing a phone number - offered as a Featured Action once the list is
large enough for drift to matter (20 Guest Records). It flags; it does not merge or fix
anything itself - it hands off to the guest list filtered to the flagged rows.

A duplicate means two Guest Records with the same name once case, spacing and punctuation
are ignored. Never the same phone: an Event cannot hold two Guest Records with one number.

## Live Invite Preview Link

A shareable link to the guest-facing invitation site exactly as a Guest would see it.
It is the artifact you'd hand to someone else to look at, not a tool for changing
anything.

It opens the RSVP page with a sample guest; every answer given there plays out on screen
and writes nothing. The link belongs to the Event, not to any Guest. It is offered as a
Featured Action once the Event has one.

## Free to Plan, Pay to Send

The commercial boundary. Planning the Event costs nothing: creating it, building or
importing the guest list, budget, and collaborating. Payment unlocks **outbound reach** -
the WhatsApp lifecycle and the Call Rounds.

Phrased from the Couple's side: free means *you plan*; paid means *we run your RSVP
campaign*.

## Record Package

How many Guest Records an Event may reach: its **Paid Records** plus its **Bonus
Records**. It caps sending, never planning - the guest list may grow past it, but only
Guest Records inside the package are sent to.

A Guest Record is inside the package if it has already been Reached, or if it has a phone
number and is among the unreached Guest Records that got theirs earliest and still fit in
what is left. The rest with a phone are **outside the package** and are skipped when a
Schedule sends, until the package grows or the list shrinks. A Guest Record with no phone
is neither: nothing can be sent to it, so the package does not count it. Nor does it count
one whose number is a **Dead Number** or a **Wrong Person**, until the number is edited.

_Avoid_: plan (a **Plan** is what the records are bought for, not how many), tier,
capacity, quota, balance

## Plan

What an Owner's Guest Records are bought for, which sets the rate per record. There are
two:

- **WhatsApp** - an Invitation, two Follow-ups, an Event Reminder and a Thank You (on the
  Classic Message Plan: an Initial Invitation, two Confirmation rounds, an Event Reminder and a Thank You)
- **WhatsApp + calls** - all of that, plus two **Call Rounds**

On the Classic Message Plan, an Advance Reminder an Operator added is included on either Plan and is
never an **Extra Schedule**.

A Plan has no size; the Record Package says how many. It is stored as the payment's channel
(`record_package_channel`). SMS is no longer sold as a Plan - SMS reaches a Guest only as an
**SMS Fallback**.

_Avoid_: tier, channel (in Owner-facing copy)

## Paid Records

The number of Guest Records the Owner paid for, at their Plan's rate per record. It only
grows - buying more records adds to it at the same rate.

## Top-up

A payment that adds Paid Records to a Record Package that is already open. It is bought on
the package's own Plan, at that Plan's rate, in steps of 10, and earns no Bonus Records.
Only a paid package can be topped up, and only until the Event day is over.

_Avoid_: upgrade (that would change the Plan, which a Top-up never does)

## Extra Schedule

A Schedule bought beyond what the Plan includes. It is a payment of its own, recorded by an
Operator once the package is open, and it adds no records. The Operator creates the
Schedule by hand; the payment does not point to it.

_Avoid_: add-on (say what was bought)

## Bonus Records

Free Guest Records added on top of the Paid Records as a gift: 10 once 200 or more are paid
for, 20 once 400 or more are, none below 200. Each step replaces the one before, so 400 paid
earns 20, not 30. A flat number per step, never a percentage. Only the payment that opens
the package counts towards them; a Top-up never adds any.

_Avoid_: reserve records (retired with tiers)

## Reached

A Guest Record is Reached once anything has been sent to it. A Reached Guest Record stays
counted against the Record Package even if it is later deleted.

---

## Partner

An outside business - a DJ, a photographer, a venue - that sends Couples to Kululu in
exchange for a fixed Commission. A Partner is invited by Kululu; nobody becomes one by
signing up alone. The Partner works in Kululu Partners, never in an Event.

Distinct from an **Owner** or a co-planner: a Partner never sees inside a referred Event.
_Avoid_: Affiliate, vendor, supplier

## Referral

The link between a Partner and one Couple's account, made when the Couple arrives through
that Partner. An account has at most one Referral, and it never moves to another Partner.

A Referral is **registered** from the moment it is made, and **qualified** the first time
one of the account's Events is paid for with real money. An Event given as a gift (a
payment of ₪0) does not qualify it. Only a qualified Referral earns a Commission, and it earns exactly one - Events paid
after that earn nothing.

## Partner Code

A Partner's short, human-readable word that a Couple can type in, and that Kululu also
puts in the Partner's link. The link and the typed code are the same thing, so there is
only one way to be referred.

A Partner Code can be applied until the account's first Event is paid. Once applied it is
locked: the first code wins, and no code can be added after payment.
_Avoid_: Coupon, promo code, referral link (as separate things)

## Referral Gift

What the Couple receives for arriving through a Partner: one extra WhatsApp Schedule on
their first paid Event, carrying a **Granted** Entitlement. It is the Couple's reason to
use a Partner Code, and it is always presented as a gift, not as a discount.

## Commission

The fixed amount a Partner earns for one qualified Referral. Fixed per Referral, never a
share of what the Couple paid.

Each Partner has their own rate. The rate in force when a Referral qualifies is the one it
earns - a later change to the Partner's rate never alters a Commission already earned.

## Payout Statement

One Partner's Commissions for one calendar month, issued on the first of the following
month. A Referral that qualifies in a month is on that month's Statement.

A Payout Statement is paid only against the Partner's own tax invoice or receipt for its
exact amount. It moves from **issued**, to **invoiced** once the Partner provides that
document, to **paid** once Kululu has transferred the money.

