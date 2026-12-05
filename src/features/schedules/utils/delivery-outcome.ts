/**
 * A Delivery as the Owner reads it - its outcome and its messages - shared by
 * the Schedule Results tab (every guest of one Schedule) and the guest
 * drawer's Communication tab (every Schedule of one guest).
 */

import { isSmsFallbackTrigger, smsFallbackReason, type SmsFallbackReason } from './send-helpers';
import { isHandTrigger } from './hand-delivery';
import type { FallbackDeliveryRow } from '../services/send-sms-fallback';
import type { MarketingCapHold } from './marketing-cap-retry';

/**
 * How a schedule's Delivery reads to the Owner (CONTEXT.md: Delivery, Reached).
 *
 * - `whatsapp` / `sms`: Reached, over that channel - the provider confirmed
 *   delivery. For SMS that is the ActiveTrail report the SMS poll reads.
 * - `on_its_way`: WhatsApp accepted it, the phone has not confirmed yet - or
 *   WhatsApp withheld an Ask for its marketing limits and a Marketing Cap
 *   Retry is coming (ADR 0056).
 * - `sms_on_its_way`: an SMS is on its way and not confirmed yet - either
 *   accepted by ActiveTrail with no report back, or, after WhatsApp failed, an
 *   automatic SMS Fallback being sent or due once the Schedule settles. Never
 *   the second while a Fallback Freeze holds the batch.
 * - `not_delivered`: every attempt failed and no SMS is coming by itself - a
 *   System-level Failure, a frozen Schedule, or an SMS that failed too.
 * - `no_phone`: targeted, but no attempt was possible, so no send ever
 *   happened. Listed in the table and excluded from the audience total.
 * - `outside_package`: targeted, but the Guest Record was outside the Record
 *   Package when the Schedule sent (ADR 0027). Listed and excluded the same way.
 * - `dead_number` / `wrong_person`: targeted, but a call had proved the number
 *   dead or someone else's, so nothing was sent (ADR 0061). Listed and excluded
 *   the same way.
 */
export type GuestDeliveryOutcome =
  | 'whatsapp'
  | 'sms'
  | 'on_its_way'
  | 'sms_on_its_way'
  | 'not_delivered'
  | 'no_phone'
  | 'outside_package'
  | 'dead_number'
  | 'wrong_person';

/** The outcomes of a Delivery nothing was sent for, each with its own reason. */
export const NOT_SENT_OUTCOMES = ['no_phone', 'outside_package', 'dead_number', 'wrong_person'] as const;
export type NotSentOutcome = (typeof NOT_SENT_OUTCOMES)[number];

export function isNotSentOutcome(outcome: string | null | undefined): outcome is NotSentOutcome {
  return NOT_SENT_OUTCOMES.includes(outcome as NotSentOutcome);
}

/**
 * One message on one channel, as the Owner may see it: which channel, and how
 * far it got. Deliberately without the error code, the provider id or who
 * pressed the button - those are Operator facts (CONTEXT.md: Delivery Attempt).
 */
export type GuestDeliveryStep = {
  channel: 'whatsapp' | 'sms';
  /** Why this message is an SMS Fallback; null when it is not one */
  fallback: SmsFallbackReason | null;
  /**
   * A Hand Delivery: an Operator sent it from a Kululu team phone and said it
   * arrived (ADR 0052). Delivered on their word, so never read.
   */
  byHand?: true;
  /**
   * Reached by Reply: the Guest replied to this message, so it reached them
   * whatever WhatsApp reported (ADR 0057). Its delivery time is the reply's.
   */
  byReply?: true;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  /**
   * When this message was found not to have arrived. The table has no failed-at
   * column, so it is the attempt's last update - the moment the failure landed.
   */
  failedAt?: string;
};

export type GuestInteractionRow = {
  guestId: string;
  guestName: string;
  /** As stored (E.164); missing for a record with no phone number */
  phone?: string;
  /** The Delivery's messages, oldest first. Empty for a guest never sent to */
  steps: GuestDeliveryStep[];
  /** Null for a guest who interacted but has no delivery record (a shared link) */
  delivery: GuestDeliveryOutcome | null;
  /**
   * WhatsApp read receipt - the guest opened the message itself. SMS reports
   * delivery at most, never reading, so an SMS guest stays false here forever
   * and the UI shows those as not-applicable rather than unseen.
   */
  seen: boolean;
  seenAt?: string;
  /** When the message left us - the only timestamp a guest who did nothing has */
  sentAt?: string;
  response?: 'rsvp_confirm' | 'rsvp_decline';
  respondedAt?: string;
  /**
   * The answer this one replaced in the same Schedule - a Guest who confirmed
   * for 4 and then declined. Only the latest answer counts; this is shown so a
   * change of mind is not hidden behind it.
   */
  previousAnswer?: {
    response: 'rsvp_confirm' | 'rsvp_decline';
    guestCount?: number;
    at: string;
  };
  /**
   * Set on a Schedule that asks only the Guests who had not answered (an Advance
   * Reminder, ADR 0051) for a Guest it did not ask. Such a Guest has no answer to
   * be waiting for, so they are left out of every RSVP count.
   */
  notAsked?: true;
  /** What the guest entered on the RSVP form at the time they responded */
  guestCount?: number;
  /** Headcount on the guest record now - one record can cover a whole family */
  amount: number;
  /** Special Meals per type as answered at the time, e.g. { vegan: 1 } */
  mealCounts?: Record<string, number>;
};

/**
 * The outcome the Owner reads, once the two things only a whole Schedule can
 * know are settled: whether a Marketing Cap Retry holds the Delivery (ADR 0056)
 * and whether an SMS Fallback is on its way. Shared by the Results tab and the
 * guest drawer so they never tell the Owner two stories.
 *
 * A retry still to come reads as on its way - a message genuinely is. One
 * ended by the Guest's answer has nothing coming, so it reads as its status.
 */
export function ownerDeliveryOutcome(
  row: { status: string | null; delivery_method: string | null; not_sent_reason: string | null },
  hold: MarketingCapHold,
  smsComing: boolean,
): GuestDeliveryOutcome {
  if (hold?.kind === 'awaiting_retry') return 'on_its_way';
  if (smsComing && hold === null) return 'sms_on_its_way';
  return toDeliveryOutcome(row.status, row.delivery_method, row.not_sent_reason);
}

export function toDeliveryOutcome(
  status: string | null,
  channel: string | null,
  notSentReason: string | null,
): GuestDeliveryOutcome {
  switch (status) {
    case 'delivered':
    case 'read':
      return channel === 'sms' ? 'sms' : 'whatsapp';
    case 'sent':
      // Accepted, not confirmed - on either channel.
      return channel === 'sms' ? 'sms_on_its_way' : 'on_its_way';
    case 'failed':
      return 'not_delivered';
    case 'not_sent':
      return isNotSentOutcome(notSentReason) ? notSentReason : 'no_phone';
    default:
      // pending: reserved just before sending, the attempt not recorded yet
      return 'on_its_way';
  }
}

export type DeliveryAttemptRow = {
  channel: string;
  status: string;
  error_code: number | null;
  triggered_by: string;
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
  /** When the Guest replied to this message - proof it reached them (ADR 0057) */
  replied_at?: string | null;
  created_at: string;
  updated_at: string;
};

export function toDeliverySteps(attempts: DeliveryAttemptRow[] | null): GuestDeliveryStep[] {
  const reason = smsFallbackReason(attempts ?? []);
  return (attempts ?? [])
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((attempt) => {
      // A reply outranks what WhatsApp reported: the message arrived. Its
      // failure stays an Operator fact, so the Owner is not shown one.
      const replied = attempt.replied_at ?? undefined;
      return {
        channel: attempt.channel === 'sms' ? 'sms' : 'whatsapp',
        fallback: isSmsFallbackTrigger(attempt.triggered_by) ? reason : null,
        ...(isHandTrigger(attempt.triggered_by) ? { byHand: true as const } : {}),
        ...(replied && !attempt.delivered_at ? { byReply: true as const } : {}),
        sentAt: attempt.sent_at ?? undefined,
        deliveredAt: attempt.delivered_at ?? replied,
        readAt: attempt.read_at ?? undefined,
        failedAt: attempt.status === 'failed' && !replied ? attempt.updated_at : undefined,
      };
    });
}

/**
 * A Delivery in the shape the SMS Fallback classifier reads, so the results
 * tab and the guest drawer ask `awaitingSmsFallback` the same question.
 */
export function toFallbackRow(
  row: { id: string; status: string; guest_id: string },
  guest: {
    name: string;
    phone_number: string | null;
    rsvp_status?: string | null;
    rsvp_changed_at?: string | null;
  },
  attempts: readonly DeliveryAttemptRow[],
): FallbackDeliveryRow {
  return {
    id: row.id,
    status: row.status,
    guest_id: row.guest_id,
    confirmation_token: null,
    guests: {
      name: guest.name,
      phone_number: guest.phone_number,
      rsvp_status: guest.rsvp_status,
      rsvp_changed_at: guest.rsvp_changed_at,
    },
    message_delivery_attempts: attempts.map((attempt) => ({
      channel: attempt.channel,
      status: attempt.status,
      error_code: attempt.error_code,
      error_message: null,
      sent_at: attempt.sent_at,
      created_at: attempt.created_at,
    })),
  } as FallbackDeliveryRow;
}
