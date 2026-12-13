/**
 * Which Message Plan an Event is on, and the Schedule Type facts both plans
 * share (ADR 0053, 0055). Pure, so the send path, the pages and the Back
 * Office all read the same rule.
 *
 * `event_reminder` and `post_event` belong to both plans, so a reader that
 * needs to know how one of those behaves (its Due Time rule, its gift button)
 * asks the Event's plan, never the key alone.
 */

export type MessagePlan = 'classic' | 'current';

/**
 * `events.message_plan` as read off a row. Anything but 'current' is Classic,
 * so a query that did not select the column behaves exactly as before.
 */
export function parseMessagePlan(value: unknown): MessagePlan {
  return value === 'current' ? 'current' : 'classic';
}

/** Whether a value is one of the two plans exactly - for input that must not default. */
export function isMessagePlan(value: unknown): value is MessagePlan {
  return value === 'classic' || value === 'current';
}

/**
 * The current plan's own Schedule Types: the two Asks and the Save the Date
 * (ADR 0064). It shares event_reminder and post_event.
 */
const CURRENT_PLAN_ONLY_TYPE_KEYS: readonly string[] = ['save_the_date', 'invitation', 'follow_up'];

/**
 * Whether a Schedule Type is an **Ask**: a message a Guest answers from, with
 * the RSVP quick replies. The Classic Confirmation, and the current plan's
 * Invitation and Follow-up. The Classic Initial Invitation does not ask, and
 * the Advance Reminder's RSVP row is a family axis, not an Ask.
 */
export const ASK_SCHEDULE_TYPE_KEYS = ['confirmation', 'invitation', 'follow_up'] as const;

export function isAsk(scheduleTypeKey: string | null | undefined): boolean {
  return (ASK_SCHEDULE_TYPE_KEYS as readonly (string | null | undefined)[]).includes(scheduleTypeKey);
}

/** Whether a Schedule Type exists only on the current Message Plan. */
export function isCurrentPlanOnlyType(scheduleTypeKey: string | null | undefined): boolean {
  return !!scheduleTypeKey && CURRENT_PLAN_ONLY_TYPE_KEYS.includes(scheduleTypeKey);
}

/**
 * The channel a message Schedule sends on. Classic reads it off its catalog
 * row; the current plan has none (ADR 0055) and always sends WhatsApp first,
 * with the SMS Fallback behind it.
 */
export function scheduleChannel(
  templateChannel: string | null | undefined,
  messagePlan: MessagePlan,
): string | null {
  if (messagePlan === 'current') return 'whatsapp';
  return templateChannel ?? null;
}

/**
 * Whether a message Schedule renders from the current plan's code (ADR 0055)
 * rather than from its own Template row. Classic never does. On the current
 * plan every Schedule does, except one carrying a **Bespoke Template**: an
 * Operator's one-off for one Event (a re-send of a fixed invitation video, with
 * no RSVP buttons) is sent as written, through the Classic catalog path.
 */
export function rendersFromMessagePlan(
  messagePlan: MessagePlan,
  template: { eventId: string | null } | null | undefined,
): boolean {
  if (messagePlan !== 'current') return false;
  return !template?.eventId;
}
