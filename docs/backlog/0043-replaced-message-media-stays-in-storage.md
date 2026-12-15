# A replaced or removed message file stays in storage

Status: open

## Problem

The media cards on the Schedule screens (ADR 0065) upload a file the moment it is picked
and save its public URL. Replacing or removing it only changes the URL on the row; the old
file stays in the `invitations` or `invitation-videos` bucket. Every replaced Save the Date
image, Follow-up image and invitation image is left behind. The videos are mostly spared:
`uploadInvitationVideo` and `uploadSaveTheDateVideo` write one path per Event and
overwrite it.

Switching a Follow-up from its own image to the invitation image also clears its
`own_image_url` and leaves the file.

## What is known

- Before ADR 0065, the Event details page deleted a removed invitation image after the
  save (`deleteInvitationImage` in `updateEventDetails`). The Schedule screens deliberately
  do not: a file may still be what a sent message or an RSVP link points at. A sent
  Schedule is locked, so its own file is never replaced, but the old file can be the one a
  Test Message, a Hand Delivery or a cached WhatsApp preview used.
- Image paths carry a timestamp (`<event>/save-the-date-<ts>`, `<event>/follow-up-<schedule>-<ts>`,
  `<event>/invitation-<ts>`), so a sweep can tell which files are still referenced by
  listing an Event's folder and comparing against `events.invitations.image_url` and
  `schedules.own_image_url` / `own_video_url`.
- Deleting an Event already removes its whole folder (`removeEventStorage`).

## What done would mean

- A sweep (or a delete at save time, once nothing sent can point at the file) that
  removes an Event's files that no row references and that are older than a grace period.
- No file referenced by a Schedule, sent or not, or by the Event, is ever deleted.
