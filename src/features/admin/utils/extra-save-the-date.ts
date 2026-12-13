import { eventDaysFromToday } from '@/lib/date-time';
import type { MessagePlan } from '@/features/schedules/utils/message-plan-kind';
// Deep import: pure, and the schedules barrel carries the send path.
import { SAVE_THE_DATE_TYPE_KEY } from '@/features/schedules/utils/save-the-date';
import { SAVE_THE_DATE_MESSAGE } from './labels';

/**
 * A Save the Date is an Extra Schedule an Operator adds (ADR 0064): undated,
 * to everyone who has not declined, with no attachment until the Owner uploads
 * one. Pure so the action and its test agree. The database refuses the same
 * cases (20261213000000_save_the_date.sql); this says why in Hebrew first.
 */

export type ExtraSaveTheDateEvent = {
  status: string | null;
  eventDate: string | null;
  messagePlan: MessagePlan;
  canCreateSchedules: boolean;
};

export type ExtraSaveTheDateSchedule = {
  scheduleTypeKey: string;
  status: string | null;
  sentAt?: string | null;
  dispatchedAt?: string | null;
};

/** Whether a Schedule has gone out or is under way (claimed). */
function hasGoneOut(row: ExtraSaveTheDateSchedule): boolean {
  return row.status === 'sent' || !!row.sentAt || !!row.dispatchedAt;
}

/**
 * Why an Operator cannot add a Save the Date to this Event, or null when they
 * can: the current plan only, one per Event, and only while the Invitation
 * has not gone out.
 */
export function extraSaveTheDateRejection(
  event: ExtraSaveTheDateEvent,
  schedules: readonly ExtraSaveTheDateSchedule[],
  now = new Date(),
): string | null {
  if (event.messagePlan !== 'current') {
    return `אפשר להוסיף ${SAVE_THE_DATE_MESSAGE} רק לאירוע על תוכנית ההודעות החדשה`;
  }
  if (event.status !== 'published') return 'האירוע הזה לא פורסם';
  if (!event.eventDate) return 'לאירוע הזה אין תאריך';
  const days = eventDaysFromToday(event.eventDate, now);
  if (days !== null && days < 0) return 'האירוע כבר עבר';
  if (schedules.some((row) => row.scheduleTypeKey === SAVE_THE_DATE_TYPE_KEY)) {
    return `כבר יש לאירוע הזה ${SAVE_THE_DATE_MESSAGE}`;
  }
  if (schedules.some((row) => row.scheduleTypeKey === 'invitation' && hasGoneOut(row))) {
    return `ההזמנה כבר נשלחה, ו${SAVE_THE_DATE_MESSAGE} יוצאת לפניה`;
  }
  return null;
}

/** The new Save the Date's row. The database fixes its audience and defaults the rest. */
export function extraSaveTheDateRow(event: ExtraSaveTheDateEvent) {
  return {
    scheduled_date: null,
    target_status: 'not_declined' as const,
    wording: 'kululu' as const,
    attachment: 'none' as const,
    // Locked like the rest of the plan while the Event cannot send.
    status: event.canCreateSchedules ? null : ('disabled' as const),
  };
}
