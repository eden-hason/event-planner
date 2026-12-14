import { CALENDAR_TEXT } from '../message-plan/message-parts';

/**
 * The Save the Date's calendar button (ADR 0064): a quick reply whose tap is
 * answered with a session message carrying the link to the Save the Date's
 * page, so the page opens in the phone's own browser rather than WhatsApp's.
 *
 * The send fills the button's payload with the Event's short code, all the
 * answer needs. It is the same for every Guest and for a Test Message, and the
 * short code already travels in every Guest link.
 *
 * Shape: `kcal1|<short code>`. Not a Confirmation Conversation id (`kc1|`),
 * which `parseConversationId` keeps refusing.
 */

const PREFIX = 'kcal1';
const SEP = '|';
const SHORT_CODE = /^[A-Za-z0-9]{4,32}$/;

/** The payload the send puts on the calendar button. */
export function calendarReplyPayload(shortCode: string): string {
  return `${PREFIX}${SEP}${shortCode}`;
}

/** The short code a calendar button's payload carries, or null for any other payload. */
export function parseCalendarReplyPayload(payload: string | null | undefined): string | null {
  if (!payload) return null;
  const [prefix, code, ...rest] = payload.split(SEP);
  if (prefix !== PREFIX || rest.length || !code || !SHORT_CODE.test(code)) return null;
  return code;
}

/**
 * Whether a text is the calendar button's label. Some WhatsApp clients send a
 * tap as its label, quoting the message, rather than as a button with its
 * payload (ADR 0040).
 */
export function isCalendarReplyLabel(text: string): boolean {
  return text.replace(/\s+/g, ' ').trim() === CALENDAR_TEXT;
}

/** The Save the Date's page, which offers Google Calendar and an .ics. */
export function saveTheDatePageUrl(siteUrl: string, shortCode: string): string {
  return `${siteUrl.replace(/\/+$/, '')}/s/${shortCode}`;
}

/** The answer to a tap: one line and the link, on its own line so it is easy to tap. */
export function calendarReplyBody(siteUrl: string, shortCode: string): string {
  return `להוספת האירוע ליומן לחצו על הקישור 👇\n${saveTheDatePageUrl(siteUrl, shortCode)}`;
}
