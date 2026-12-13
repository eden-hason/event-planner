# A Save the Date is its own Schedule Type, sold as an Extra

Date: 2026-12-13

## Status

Accepted. Not built. Amends ADR 0053: the current Message Plan gains a fifth Schedule
Type, which no Event is seeded with.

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
  image and video. One always-on "הוספה ליומן" button, to `/s/<code>`, the page that shows
  the Save the Date's media and offers Google Calendar and an .ics; on SMS the same page is
  its link line. Not `/cal/<code>` directly, as Classic's `save_the_date_1` did: inside
  WhatsApp's in-app browser that link could end on an error page (an .ics the browser
  cannot open, or a signed-out Google), so the Guest lands on a plain page and picks.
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

## Consequences

- There is no in-app way for an Owner to ask for one. It is sold by the team.
- Nothing in code holds it back before Meta approves the templates. Operators simply don't
  add one until approval, and pilot it on one Event first.
- Everything that lists the plan's stages (the shape union, `allShapes`, the timeline,
  Results, Test Message, Hand Delivery, the Back Office labels) learns a fifth stage. Asks
  stay the Invitation and the Follow-ups.
