# Message media is chosen on the Schedule

Date: 2026-12-15

## Status

Accepted. Amends ADR 0053 (where the Asks' attachment is chosen) and ADR 0064 (own media
is no longer the Save the Date's alone). Closes backlog 0040.

## Context

On the current Message Plan, what a message attaches was chosen in two places. The Save
the Date (ADR 0064) uploaded its own image or video on its Schedule screen. The Invitation
and the Follow-ups used the Event details page's "מדיה להודעות" card, which uploaded the
Event's invitation image and video and wrote the Invitation's and every open Follow-up's
`attachment` at once. The Schedule screen only showed that choice, with a link away.

So an Owner chose a message's media somewhere other than where they wrote the message, and
two screens edited the same things. The Follow-ups also could not have a different image
from the Invitation (backlog 0040): beside an image Invitation they could only reuse the
same picture, and an image uploaded "for the Follow-ups" beside a video Invitation was
really the Event's image, so it also showed on the RSVP page and Home.

## Decision

- **Every message that attaches media chooses it on its own Schedule screen**, on one card
  that saves the moment a file is picked or a choice is made, as the Save the Date's did.
- **The Invitation attaches the Event's invitation image or video.** Its card uploads into
  `events.invitations.image_url` and `events.invitation_video_url`, because the
  Invitation's artwork is the Event's: the RSVP page and Home show it too, and the Owner
  uploads it once. It is saved by `updateInvitationMedia`, which writes the Event's file
  and then the Invitation's `attachment`.
- **A Follow-up attaches the invitation image, an image of its own, or nothing.** Its own
  image is stored in `schedules.own_image_url`, on each Follow-up separately. One rule,
  with no new column or enum value:
  - `attachment = image` and no own image: the Event's invitation image, read live
  - `attachment = image` and an own image: its own image
  - `attachment = none`: nothing (an own image may stay stored, to switch back to)

  Every existing Follow-up has no own image, so it keeps sending exactly what it did, and
  nothing is backfilled. Switching from its own image to the invitation image clears the
  own one, after the Owner confirms. A Follow-up still never attaches a video.
- **The Event's media is fixed once the Invitation is sent.** Its card locks like any
  sent Schedule, `updateInvitationMedia` refuses, and on the current plan the Event details
  page shows the media read only, with a link to the Invitation. So links already sent and
  the Follow-ups that use the invitation image never change under the Guests. An Owner who
  wants a new picture later uploads one on a Follow-up. The lock is in the app, not a
  trigger on `events`, which many paths write.
- **Removing the invitation image is confirmed** when open Follow-ups still send it, since
  they would go out text only. Replacing it is not confirmed: those Follow-ups are meant
  to follow the invitation image.
- **The RSVP page shows what the Delivery's Schedule sent**, a Follow-up's own image
  included (`rsvpAttachment` reads the same `mediaSourceFor` as the send).
- **A replaced or removed file stays in storage** (backlog 0043).
- **Classic Events are unchanged**: they keep the Event details invitation image section.

## Considered Options

- **Every attachment stage owns its files, the Invitation too.** Rejected: the RSVP page,
  Home and Classic still read the Event's invitation image, so the Owner would upload the
  same artwork twice, or the two would drift apart.
- **Only move the picker, keep one image per Event.** Rejected: it leaves backlog 0040
  open, and the Follow-ups still cannot differ from the Invitation.
- **One image shared by all Follow-ups** (the design in backlog 0040). Rejected: per
  Follow-up is the same model as the Save the Date, and lets a second Follow-up differ
  from the first, for no extra storage.
- **A flag saying which image a Follow-up sends**, so switching to the invitation image
  keeps its own file referenced. Rejected: another column and trigger case for a rare
  switch. The file itself stays in storage anyway.
- **A video on a Follow-up.** Out of scope: it needs new Meta templates and approval.
- **An "apply to all open Follow-ups" shortcut.** Not now: there are two Follow-ups by
  default, and the default (the invitation image) is what most Owners want.

## Consequences

- Migration `20261215000000_follow_up_own_image.sql` lets a Follow-up carry
  `own_image_url`, never `own_video_url`, and keeps refusing own media everywhere else.
- `updateMessageMedia`, `messageMediaState` and the Event details media form values are
  gone. The Schedule screen's read-only attachment card is replaced by the media card.
- The Owner can no longer change the Event's invitation image or video on a current-plan
  Event once the Invitation is sent, from any screen.
- The Test Message, Hand Delivery, the SMS Fallback and the preview all render through
  `mediaSourceFor`, so they follow a Follow-up's own image with no change of their own.
