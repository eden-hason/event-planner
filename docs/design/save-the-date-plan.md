# Save the Date - Build Plan

**Date:** 2026-12-13
**Binding:** [ADR 0064](../adr/0064-a-save-the-date-is-its-own-schedule-type-sold-as-an-extra.md),
plus ADR 0053, 0054 and 0055. Vocabulary is defined in [`CONTEXT.md`](../../CONTEXT.md), in
particular **Save the Date**, **Ask**, **Kululu Wording**, **Personal Message**, **Wrapper**
and **Rendition**.

Current Message Plan only. Classic Events keep `save_the_date_1` on their Initial
Invitation and are untouched.

---

## 1. The message

### Kululu Wording (one per attachment: image, video, none)

```
Save the Date 💫

{{celebrationLine}}

📅 {{eventDate}}

שריינו את התאריך - מחכים לחגוג אתכם!🥂
```

Button: `הוספה ליומן`, a quick reply whose payload names the Event (`kcal1|<short code>`).
A tap is answered with a session message linking to the Save the Date's page, which offers
`יומן Google` and `יומן Apple או Outlook` (`/cal/<code>?as=google` and `?as=ics`). It was
first a URL button to that page, but WhatsApp opened it in its in-app browser, where an .ics
cannot reach the iPhone's calendar and Google is signed out; a link in a session message
opens in the phone's own browser (ADR 0064, amended 2026-12-14).

`celebrationLine` is one whole-line field, like `approachingLine`, because its verb and
emoji agree with the Event type: "נועה ודורון מתחתנים! 💍", "נועה ודורון חוגגים חינה! 💍",
"רועי חוגג בר מצווה! 🎉", "נועה חוגגת בת מצווה! 🎉". The venue is never named, even when
the Event has one. (Reworded 2026-12-13; the first approved text opened "שמרו את התאריך 🗓️"
and used `approachingLine`.)

### Personal Message (image, video or none × 1-3 paragraphs)

```
Save the Date 💫

{{p1}}
·
{{p2}}

להוספה ליומן 👇
```

The separator is the one the other stages' Personal Message templates use (meta-templates
doc 2.3). Same button.

### SMS Rendition

Word for word the WhatsApp text, except that the Wrapper's closing line "להוספה ליומן 👇"
is dropped: the link line below says the same. The button becomes a link line to the
same `/s/<code>` page: it shows the Save the Date's media, the details and the calendar
choices, and is the only way an SMS Guest sees the image or video.

### Names (by `templateNameFor`)

`save_the_date_kululu`, `save_the_date_kululu_image`, `save_the_date_kululu_video`,
`save_the_date_personal[_image|_video]_p1..p3`. That's 12 templates, all **MARKETING**.

---

## 2. Phases

Each phase is one PR. Unit tests cover the pure parts (`npm test`). The migration is
checked on `npx supabase db reset`. Before you pick the migration version, check
`origin/main` and the open PRs.

### Phase 1 - Database

One migration, `YYYYMMDD000000_save_the_date.sql`, with a header that says why:

- A `schedule_types` row `save_the_date`, a message type, sorted before `invitation`.
- `schedules.attachment_url text` (or a name in keeping with the existing columns): the
  Save the Date's own image or video. Allowed only on `save_the_date`.
- `enforce_schedule_message_plan` extended:
  - `save_the_date` only on a `current` Event.
  - Defaults: `wording` is `kululu` and `attachment` is `none`. No `gift_button`.
  - At most one per Event. A partial unique index is fine.
  - Refused when the Event's Invitation is already sent.
  - Due Time: refused when it is not before a dated Invitation. The Invitation's own
    guard is the reverse: it is refused when it is not after a dated Save the Date.
  - `target_status` fixed to "not declined". Use whatever value the audience filter
    already has for pending + confirmed; if none exists, add one and say so in the
    header.
- Expiry: a Save the Date whose Event's Invitation has sent is expired with its own
  reason. That sits beside the 48h and past-Event rules, wherever they are evaluated.
- Storage: decide whether the Save the Date media uses the bucket and path pattern of
  `events.invitation_video_url` and the invitation image (the default) or one of its own.
  Video: MP4, at most 16 MB, as the invitation video.
- Visitor: no new table, so no `visitor_open_tables` decision is needed. Confirm the guard
  still passes on `db reset`.
- A guard at the end: the type exists, the trigger refuses a second Save the Date, and it
  refuses one on a Classic Event.

### Phase 2 - Message Plan code (`src/features/schedules/message-plan/`)

- `shape.ts`: `save_the_date` in `STAGES` and `STAGE_SCHEDULE_TYPE`, and a
  `SaveTheDateShape` (Kululu × attachment, Personal × attachment × paragraphs) in
  `MessageShape` and `allShapes()`. `isAskStage` is unchanged.
- `stages/save-the-date.ts`: Kululu body, Wrapper, the calendar button, and
  `submittedCategory` MARKETING / MARKETING. Register it in `stages/index.ts`.
- `message-parts.ts`: a calendar URL button type, unless the `/nav` URL-button shape
  already covers it.
- `render.ts`: the attachment link reads the Schedule's own `attachment_url` on this
  stage, and `effectiveAttachment` falls back to none when the file is gone. Add the SMS
  link line to `/s/<code>`. Add `MessageLinks.saveTheDate`.
- `types.ts`: `MessagePlanSchedule` carries the attachment URL.
- `meta-templates.ts` and its fixture: the 12 new names, listed as not yet approved.
- Tests: name per shape, render per shape (WhatsApp + SMS), no-venue in every Kululu form,
  the fallback when media is missing, the approaching line for each Event type.
- Send path: confirm that the queue, Delivery and SMS Fallback need no change for a new
  message type. The Marketing Cap Retry should stay keyed on "is an Ask", so it skips this
  stage. Check that it is.

### Phase 3 - Owner screens

- Timeline and list: the Save the Date appears first when the Event has one. Its label
  is "שמירת תאריך" (confirm the copy).
- Detail pane: the Kululu Wording / Personal Message card (reuse `personal-text-editor`
  and the 1-3 paragraph rules), plus an attachment picker (Image / Video / Text only) with
  upload on the Schedule itself. Reuse the invitation video card's upload and validation.
- Due Time guard messages, both ways, in the style of `notOnPinnedDay`, with no trailing
  periods.
- Preview: WhatsApp and SMS.
- Results: Deliveries only, with no answer columns, because it is not an Ask.
- Test Message and Hand Delivery work for it. Catch-up Send never offers it, since it
  offers only the latest Ask.

### Phase 4 - Back Office

- "הוספת שמירת תאריך" beside `add-follow-up-dialog` (`addFollowUpAdmin` in
  `event-controls.ts` is the model): undated, refused when one exists or when the
  Invitation has sent, with Hebrew reasons. Recording the payment stays separate, as for
  any Extra Schedule.
- An Operator may delete an unsent Save the Date, as they may an unsent Follow-up.
- Labels in `admin/utils/labels.ts`. The schedule controls and the send-now action
  recognise the type.

### Phase 5 - `/s/<code>` page and Meta

- `src/app/s/[code]`: on a current-plan Event with a Save the Date, show its own image or
  video (or no media) above the details and the calendar button. A Classic Event keeps
  today's page.
- `docs/design/message-plan-meta-templates.md`: a Save the Date section with the 12
  bodies, sample values and button, and a status table. Submit them as Marketing.

## 3. Rollout

1. Merge phases 1-5. Run `npm run db:push` from an up-to-date `main` after the merge.
2. Submit the 12 templates and wait for approval. Nothing in code blocks an Operator in
   the meantime; they just don't add one.
3. Pilot one paying Event end to end: add, upload media, Personal Message, date, send, an
   SMS Fallback reaching `/s`.
4. Then sell it.

## 4. Open copy to confirm while building

- The Owner-facing stage name (proposed "שמירת תאריך") and the Back Office button label.
- The guard messages for the two Due Time refusals.
