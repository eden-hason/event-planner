/**
 * What the RSVP page shows above the answer buttons: the image or video the
 * Delivery's Schedule attached, on the current Message Plan (ADR 0053). A
 * Guest who arrived from an SMS, which carries no media, sees what the
 * WhatsApp message would have shown.
 *
 * The same rule as the send: what the Schedule chose, when its stage offers
 * it (a Follow-up never the video), from where the send reads it (a
 * Follow-up's own image, else the Event's, ADR 0065), and only when the file
 * is there. A Classic Delivery, or one with no attachment, shows nothing
 * here, so the page reads as it always has.
 */

// Deep imports: both are pure, and the feature barrels carry Server Actions.
import { effectiveAttachment, mediaSourceFor } from '@/features/schedules/message-plan/render';
import { stageOfScheduleType } from '@/features/schedules/message-plan/shape';

export type RsvpAttachment = { type: 'image' | 'video'; url: string };

export function rsvpAttachment(params: {
  messagePlan: string | null | undefined;
  scheduleTypeKey: string | null | undefined;
  attachment: string | null | undefined;
  /** The Event's invitation image and video. */
  imageUrl: string | null | undefined;
  videoUrl: string | null | undefined;
  /** The Schedule's own image: a Follow-up's, when it uploaded one. */
  ownImageUrl?: string | null;
}): RsvpAttachment | null {
  if (params.messagePlan !== 'current') return null;
  const stage = stageOfScheduleType(params.scheduleTypeKey);
  if (stage !== 'invitation' && stage !== 'follow_up') return null;

  const requested =
    params.attachment === 'image' || params.attachment === 'video' ? params.attachment : null;
  const source = mediaSourceFor(
    stage,
    { ownImageUrl: params.ownImageUrl ?? null, ownVideoUrl: null },
    {
      invitations: { imageUrl: params.imageUrl ?? undefined },
      invitationVideoUrl: params.videoUrl ?? null,
    },
  );
  const chosen = effectiveAttachment(stage, requested, source);
  if (chosen === 'image' && source.imageUrl) return { type: 'image', url: source.imageUrl.trim() };
  if (chosen === 'video' && source.videoUrl) return { type: 'video', url: source.videoUrl.trim() };
  return null;
}
