# A Save the Date Video is delivered on a private page

Date: 2026-12-25

## Status

Accepted.

## Context

A Save the Date Video was ordered, paid for and delivered inside a WhatsApp chat, and
nothing about it was stored. WhatsApp recompresses videos, the couple gets two files with no
word on which is for what, and between paying and receiving there is nothing to look at.

## Decision

- **One private link per couple**, `/moments/<code>`, for the whole of the order. It shows
  the video in progress, then becomes the download page when the video is published. A
  correction replaces the files; the link never changes.
- **An order is stored**, in `moments_videos`, with no tie to an Event: a couple can buy a
  video without one.
- **The code is the only key.** The page reads one row by its code with the service role.
  The table has no policy for any app user, Visitors included, so it cannot be listed. The
  phone number is never read for the page.
- **The files are private.** The page gets links that live for an hour, and a download asks
  for a fresh one at the tap, so turning a link off also stops its files soon after.
- **A link that is off looks exactly like one that is wrong**, and names nobody.
- **The code never leaves the app.** Vercel's page views get the address without it, the
  browser sends no referrer, and PostHog is not started on the page at all, because it
  records addresses by itself.
- **On an iPhone the main button opens the share sheet**, the only way from a web page into
  Photos. Safari opens it only right after a tap, so the file is loaded ahead of the tap.
- **The page is always dark** (the "Cinema" direction), with the video across the full width
  of a phone. The video gives up height on short screens so the main download button is on
  the first screen.

## Considered Options

- **A public bucket with unguessable names.** Rejected: a file address, once shared, could
  never be turned off.
- **Pinning the download panel to the bottom of the phone's screen.** Rejected: it would
  cover the video all the time, where sizing the video to the screen keeps both in view.
- **A light page like the sales page, or one styled as a printed card.** Rejected in favour
  of the video being the page.
- **An approval step on the page.** Left out: the names, date and style are shown while the
  video is in progress, which is when a mistake is cheap to fix.

## Consequences

- Operators run it all from "סרטוני Moments" in the Back Office. The files go from the
  browser straight to storage on signed upload links, and the still is taken there from the
  end of the video.
- Replacing a file of a published video asks what the couple sees meanwhile: the current
  video, or the page in progress until it is published again. A replaced file's download is
  forgotten, so the list says whether the couple has the current one.
- No PostHog events or errors come from the page until its own events are added with the
  code taken out of every address.
- "Downloaded" on an iPhone means the share sheet was completed; the page cannot see what
  was chosen in it.
- Replaced files stay in the bucket, as with message media (backlog 0043).
