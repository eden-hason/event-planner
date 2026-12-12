/**
 * What the guest reads, copied from the app so the video shows the real flow:
 *
 * - The invitation is the `invitation_kululu_image` template
 *   (src/features/schedules/message-plan/meta-templates.fixture.ts).
 * - The conversation is src/features/confirmation/utils/conversation.ts.
 *
 * When that copy changes, change it here and re-render.
 */
/** The name guests see on Kululu's WhatsApp business account. */
// Written Kululu-first so that in right-to-left text Kululu leads, on the right.
export const SENDER = 'Kululu אישורי הגעה';

export const EVENT = {
  occasion: 'חתונה של נועה ודניאל',
  date: 'יום חמישי, 18 ביוני 2026',
  venue: 'גני הדר',
};

export const INVITATION_BODY = `משפחה וחברים יקרים,\nהוזמנתם ל${EVENT.occasion}\n\n📅 ${EVENT.date}\n📍 ${EVENT.venue}\n\nנשמח לדעת אם תגיעו 🙏🏼`;

export const NOTIFICATION_BODY = `📷 משפחה וחברים יקרים, הוזמנתם ל${EVENT.occasion}`;

export const COMING = 'נגיע בשמחה';
export const NOT_COMING = 'לא נוכל להגיע';

export const ASK_COUNT = 'איזה כיף! 🎉\nכמה תגיעו?\nהשיבו במספר בלבד';
export const GUEST_COUNT = '2';

/**
 * The Transportation Question in the hosts' own Question Wording, which the
 * Owner writes on the event details card. With no wording of theirs, Kululu asks
 * "מעוניינים בהסעה לאירוע? 🚌" (src/features/events/utils/transportation-question.ts).
 */
export const ASK_TRANSPORT = 'תהיה הסעה מכיכר רבין, ת״א 🚌\nמעוניינים להצטרף?';
export const TRANSPORT_YES = 'כן';
export const TRANSPORT_NO = 'לא';

export const SUMMARY = `תודה! אישרתם הגעה ל${EVENT.occasion} 🎉\n\nמספר אורחים: 2\nהסעה: כן`;
export const CHANGE_ANSWER = 'שינוי התשובה';

export const TAGLINE = 'תהנו מהאירוע שלכם, אנחנו נדאג לשאר';
