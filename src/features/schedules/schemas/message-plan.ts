import { z } from 'zod';

/** `schedules.personal_text`'s own check (migration 20261113000000_message_plan.sql). */
export const PERSONAL_TEXT_COLUMN_MAX = 4000;

/**
 * What the Owner's screens send to save a Schedule on the current Message
 * Plan: only the fields that changed. Checked by `checkMessagePlanSave`.
 */
export const MessagePlanSaveInputSchema = z
  .object({
    wording: z.enum(['kululu', 'personal']),
    /** `serialisePersonalText` output; null or blank for none. */
    personalText: z.string().max(PERSONAL_TEXT_COLUMN_MAX).nullable(),
    attachment: z.enum(['image', 'video', 'none']),
    giftButton: z.boolean(),
    /**
     * Own media: the Save the Date's image and video (ADR 0064), a Follow-up's
     * image (ADR 0065). Null clears it; on a Follow-up that means the Event's image.
     */
    ownImageUrl: z.url().nullable(),
    ownVideoUrl: z.url().nullable(),
    /** The Due Time, an ISO instant. Checked by the action with `dueTimeIssue`. */
    scheduledDate: z.string(),
  })
  .partial()
  .strict();

export type MessagePlanSaveInput = z.infer<typeof MessagePlanSaveInputSchema>;

/**
 * What the Invitation's media card sends (ADR 0065): the Event's invitation
 * image or video, which the Invitation attaches, and the choice. Only what
 * changed; null clears a file. Checked by `updateInvitationMedia`.
 */
export const InvitationMediaInputSchema = z
  .object({
    imageUrl: z.url().nullable(),
    videoUrl: z.url().nullable(),
    attachment: z.enum(['image', 'video', 'none']),
  })
  .partial()
  .strict();

export type InvitationMediaInput = z.infer<typeof InvitationMediaInputSchema>;
