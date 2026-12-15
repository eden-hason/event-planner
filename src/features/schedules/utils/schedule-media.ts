import type { Attachment } from '../message-plan';
import type { MessagePlanSaveInput } from '../schemas/message-plan';
import { isScheduleEditable } from './schedule-editable';

/**
 * What a Follow-up attaches, as its media card offers it (ADR 0065). Stored
 * on the Schedule as `attachment` plus `own_image_url`, with one rule the
 * renderer reads too (`mediaSourceFor`):
 *
 *  - `event_image`: attachment image, no own image - the Event's invitation image
 *  - `own_image`: attachment image, an own image - the one uploaded for it
 *  - `none`: attachment none (an own image may stay stored, to switch back)
 *
 * Never the video (ADR 0053).
 */
export const FOLLOW_UP_MEDIA_CHOICES = ['event_image', 'own_image', 'none'] as const;
export type FollowUpMediaChoice = (typeof FOLLOW_UP_MEDIA_CHOICES)[number];

type StoredFollowUpMedia = {
  attachment?: Attachment | null;
  ownImageUrl?: string | null;
};

const present = (url: string | null | undefined): url is string => Boolean(url?.trim());

export function followUpMediaChoice(stored: StoredFollowUpMedia): FollowUpMediaChoice {
  if (stored.attachment !== 'image') return 'none';
  return present(stored.ownImageUrl) ? 'own_image' : 'event_image';
}

/**
 * The choices a Follow-up's card lists. "The invitation image" is offered
 * only while the Event has one, unless it is the saved choice already (then
 * it stays, shown as missing, so the Owner sees why nothing will attach).
 */
export function followUpMediaChoices(params: {
  stored: StoredFollowUpMedia;
  eventImageUrl: string | null | undefined;
}): FollowUpMediaChoice[] {
  const current = followUpMediaChoice(params.stored);
  return FOLLOW_UP_MEDIA_CHOICES.filter(
    (choice) => choice !== 'event_image' || present(params.eventImageUrl) || current === 'event_image',
  );
}

/**
 * What picking a choice saves, or null when it needs an upload first (its
 * own image with none stored yet: the upload saves it). Choosing the
 * invitation image clears the own image, which the card confirms first
 * (`followUpChoiceDropsOwnImage`); the file itself stays in storage.
 */
export function followUpMediaSave(
  choice: FollowUpMediaChoice,
  stored: StoredFollowUpMedia,
): MessagePlanSaveInput | null {
  switch (choice) {
    case 'event_image':
      return present(stored.ownImageUrl)
        ? { ownImageUrl: null, attachment: 'image' }
        : { attachment: 'image' };
    case 'own_image':
      return present(stored.ownImageUrl) ? { attachment: 'image' } : null;
    case 'none':
      return { attachment: 'none' };
  }
}

/** Whether picking this choice drops the Follow-up's own uploaded image. */
export function followUpChoiceDropsOwnImage(
  choice: FollowUpMediaChoice,
  stored: StoredFollowUpMedia,
): boolean {
  return choice === 'event_image' && present(stored.ownImageUrl);
}

/**
 * The open Follow-ups that send the Event's invitation image: the ones that
 * would go out text only if the Owner removed it from the Invitation. A sent
 * one keeps what it went out with, so it does not count.
 */
export function followUpsOnEventImage(
  schedules: readonly {
    scheduleTypeKey: string;
    status: string | null;
    dispatchedAt?: string | null;
    attachment?: Attachment | null;
    ownImageUrl?: string | null;
  }[],
): number {
  return schedules.filter(
    (schedule) =>
      schedule.scheduleTypeKey === 'follow_up' &&
      isScheduleEditable(schedule) &&
      followUpMediaChoice(schedule) === 'event_image',
  ).length;
}

/**
 * The Invitation's media as the Event details page shows it on the current
 * plan (ADR 0065): read only, with the way to the Invitation where it is
 * chosen. Null when the Event has no Invitation.
 */
export interface InvitationMediaSummary {
  scheduleId: string;
  attachment: Attachment;
  /** Sent or claimed: the media is what went out and no longer changes. */
  sent: boolean;
}

export function invitationMediaSummary(
  schedules: readonly {
    id: string;
    scheduleTypeKey: string;
    status: string | null;
    dispatchedAt?: string | null;
    attachment?: Attachment | null;
  }[],
): InvitationMediaSummary | null {
  const invitation = schedules.find((schedule) => schedule.scheduleTypeKey === 'invitation');
  if (!invitation) return null;
  return {
    scheduleId: invitation.id,
    attachment: invitation.attachment ?? 'none',
    sent: !isScheduleEditable(invitation),
  };
}
