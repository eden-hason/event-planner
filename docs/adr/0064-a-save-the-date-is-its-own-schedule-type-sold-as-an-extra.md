# A Save the Date is its own Schedule Type, sold as an Extra

Date: 2026-12-13

## Status

Accepted. Amends ADR 0053: the current Message Plan gains a fifth Schedule Type, which no
Event is seeded with. Amended 2026-12-14: the calendar button is a quick reply answered
with the link, not a URL button (see the Amendment below). Amended by ADR 0065: a
Follow-up may also carry an image of its own, and every message's media is chosen on its
Schedule.

## Context

The Classic Message Plan's first message was a non-asking Initial Invitation
(`save_the_date_1`). ADR 0053 dropped it from the current plan and made the Invitation
always ask, so that "which message is the real invitation" is a matter of identity, not
position. Some Owners still want to announce the date weeks before they invite, with their
own artwork or video and their own words, the way a printed save-the-date works.

## Decision

- **A Schedule Type of its own**, `save_the_date`, before the Invitation. It is not an
  Ask: no RSVP buttons, nothing is answered from it, it is never followed up and never
  caught up on. The Invitation stays the first Ask and still always asks.
- **Never seeded. An Operator adds it as an Extra Schedule**, undated, from the Back
  Office. From then on the Owner dates and writes it like any other Schedule.
- **At most one per Event, always before the Invitation.** It can be added only while
  the Invitation is unsent. It cannot be dated after a dated Invitation, and the
  Invitation cannot be dated before a dated Save the Date. If the Invitation goes out
  first, the Save the Date expires.
- **Audience:** every Guest who has not declined, decided at send time.
- **Kululu Wording** opens "Save the Date 💫" and announces the hosts (a line agreeing with
  the Event type, "נועה ודורון מתחתנים! 💍") and the date, never the venue, even when one is
  set. An Owner who wants the venue writes a Personal Message (1 to 3 paragraphs, Message
  Fields, ADR 0054) inside the Wrapper "Save the Date 💫" /
  "להוספה ליומן 👇".
- **Its own image or video**, uploaded on the Schedule, apart from the Event's invitation
  image and video. One always-on "הוספה ליומן" button. It is a quick reply, and a tap is
  answered with a session message linking to `/s/<code>`, the page that shows the Save the
  Date's media and offers Google Calendar and an .ics; on SMS the same page is its link
  line. (Amended 2026-12-14, below.)
- **Failures:** SMS Fallback as for any Schedule. The Marketing Cap Retry (ADR 0056)
  stays for Asks only.
- **12 Meta templates, all Marketing:** Kululu Wording × image/video/none, and Personal
  Message × image/video/none × 1-3 paragraphs.

## Considered Options

- **An Invitation the Owner switches to "don't ask".** Rejected: it brings back exactly
  what ADR 0053 removed, an invitation whose role depends on a setting.
- **Seeded undated on every Event, included in the Plan.** Rejected for now: it is a
  paid extra, not part of what every Event needs, and seeding it would put an empty stage
  in every timeline.
- **Reuse the Event's invitation image and video.** Rejected: a save-the-date usually has
  its own artwork, and an image uploaded for it must not replace the invitation image on
  the RSVP page and Home (the same gap backlog 0040 records for Follow-ups).
- **Venue in the Kululu Wording, with or without one.** Rejected: a save-the-date often
  goes out before the venue is final. Leaving the venue out keeps one wording per
  attachment and half the Meta templates.
- **A switch for the calendar button.** Rejected: it would double every template, and
  every Event with a date can be added to a calendar.

## Amendment, 2026-12-14: the calendar button is a quick reply answered with the link

### Context

The button first opened `/s/<code>` as a URL button. In use, on an iPhone, WhatsApp opened
that page in its in-app browser too, so moving the button off `/cal/<code>` moved the
problem without fixing it: the in-app browser cannot hand an .ics to the iPhone's
calendar, and Google Calendar is signed out there. No page loaded in that browser can get
around it. ADR 0049 met the same wall with the Owner Messages: a link in a template, on a
button or in its body, opens in WhatsApp's browser, and a link in a plain session message
opens in the phone's own.

### Decision

- **"הוספה ליומן" is a quick reply, answered with a session text that carries the link to
  `/s/<code>`.** The link opens in Safari or Chrome, where both of the page's calendar
  buttons work. `/s` rather than `/cal`, so a Guest still picks Google or an .ics, and
  WhatsApp and SMS land on the same page.
- **The send gives the button a payload naming the Event**, `kcal1|<short code>`
  (`src/features/schedules/utils/calendar-reply.ts`). The answer needs nothing else, and
  it works the same for a Test Message, which has no Delivery. Unlike ADR 0049's static
  buttons, the payload means a tap is read without looking up what it quotes.
- **A typed label is read as the tap** (ADR 0040) when it quotes a Save the Date send: the
  quoted attempt names the Delivery, and with it the Event.
- **Recognised before the Confirmation Conversation and after the Owner Messages' quick
  replies.** It changes nothing about the Guest's RSVP. The inbound row records the Event
  and the action `calendar`. Like any reply to our message, the tap proves the Save the
  Date arrived (ADR 0057).
- **The 12 templates are edited in place**, keeping their names: the URL button becomes a
  quick reply with the same text. Nothing else in them changes.

### Considered Options

- **Leave the URL button and tell iPhone users to open the page in Safari.** Rejected as
  the fix: most Guests will not follow it. The page keeps the hint for anyone who lands
  there in an in-app browser anyway.
- **Break out of the in-app browser from the page** (`x-safari-https://` on iOS, an
  `intent://` link to Chrome on Android). Rejected: reported to work only in some apps and
  OS versions.
- **A `webcal://` link.** Rejected: an iPhone offers to subscribe to a calendar, not to add
  one event.
- **A static button matched by the quoted message, as ADR 0049.** Rejected: the send
  changes anyway, because the URL button's parameter goes. A payload is read without a
  query and covers Test Messages.

### Consequences

- **One more step for the Guest:** tap, wait for the answer, tap the link. Some will stop
  in between. It replaces a button that could end on an error page.
- The answer is free: the tap opened the 24-hour window.
- **Rollout order.** The code and the templates change together. A send that still
  carries the URL button's parameter is rejected by an edited template, and a send with the
  quick reply's payload is rejected by an unedited one. No Event has a Save the Date yet, so
  deploy the code, then submit the edits, and add none until Meta approves them.
- A label is matched exactly. Changing the button's text in Meta without changing
  `CALENDAR_TEXT` leaves typed labels unanswered; taps still carry their payload.

## Consequences

- There is no in-app way for an Owner to ask for one. It is sold by the team.
- Nothing in code holds it back before Meta approves the templates. Operators simply don't
  add one until approval, and pilot it on one Event first.
- Everything that lists the plan's stages (the shape union, `allShapes`, the timeline,
  Results, Test Message, Hand Delivery, the Back Office labels) learns a fifth stage. Asks
  stay the Invitation and the Follow-ups.
