import type { SupabaseClient } from '@supabase/supabase-js';
import {
  calendarReplyBody,
  isCalendarReplyLabel,
  parseCalendarReplyPayload,
} from '../utils/calendar-reply';
import { publicSiteUrl } from '../utils/parameter-resolvers';

const TAG = '[calendar-reply]';

export type CalendarReplyAnswer = {
  eventId: string;
  /** The text to send back, link included. */
  body: string;
};

/**
 * The answer to an inbound message that is a tap on a Save the Date's
 * calendar button (ADR 0064), or null for anything else.
 *
 * A tap carries the Event's short code in its payload. A text that is the
 * button's label, quoting one of our sends, is read the same way (ADR 0040):
 * the quoted attempt names the Delivery, and with it the Event. Either way the
 * Event must exist, so a payload naming no Event is not answered.
 *
 * Only reads. The caller claims the inbound message and sends the answer.
 */
export async function findCalendarReply(
  supabase: SupabaseClient,
  input: {
    /** A tap's payload, when the message is a tap. */
    payload: string | null;
    /** A tap's label, or the text typed. */
    label: string;
    quotedMessageId: string | undefined;
  },
): Promise<CalendarReplyAnswer | null> {
  const code = parseCalendarReplyPayload(input.payload);
  const event = code
    ? await eventByShortCode(supabase, code)
    : isCalendarReplyLabel(input.label) && input.quotedMessageId
      ? await eventByQuotedSend(supabase, input.quotedMessageId)
      : null;
  if (!event) return null;

  return { eventId: event.id, body: calendarReplyBody(publicSiteUrl(), event.shortCode) };
}

type FoundEvent = { id: string; shortCode: string };

async function eventByShortCode(
  supabase: SupabaseClient,
  shortCode: string,
): Promise<FoundEvent | null> {
  const { data, error } = await supabase
    .from('events')
    .select('id, short_code')
    .eq('short_code', shortCode)
    .maybeSingle();
  if (error) {
    console.error(`${TAG} Could not look up the Event by short code:`, error);
    return null;
  }
  return data?.short_code ? { id: data.id as string, shortCode: data.short_code as string } : null;
}

/** The Event of the Save the Date send a typed label quotes, if it quotes one. */
async function eventByQuotedSend(
  supabase: SupabaseClient,
  quotedMessageId: string,
): Promise<FoundEvent | null> {
  const { data, error } = await supabase
    .from('message_delivery_attempts')
    .select(
      'message_deliveries!inner (schedules!inner (schedule_types (key), events!inner (id, short_code)))',
    )
    .eq('channel', 'whatsapp')
    .eq('external_message_id', quotedMessageId)
    .maybeSingle();
  if (error) {
    console.error(`${TAG} Could not look up a quoted message:`, error);
    return null;
  }
  if (!data) return null;

  const schedule = (
    data.message_deliveries as unknown as {
      schedules: {
        schedule_types: { key: string } | null;
        events: { id: string; short_code: string | null };
      };
    }
  ).schedules;
  // The label alone is not enough: only a Save the Date has this button.
  if (schedule.schedule_types?.key !== 'save_the_date' || !schedule.events.short_code) return null;
  return { id: schedule.events.id, shortCode: schedule.events.short_code };
}
