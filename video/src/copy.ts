/**
 * What the guest reads, copied from the app so the video shows the real flow:
 *
 * - The invitation is the `invitation_kululu_image` template
 *   (src/features/schedules/message-plan/meta-templates.fixture.ts).
 * - The conversation is src/features/confirmation/utils/conversation.ts.
 * - Meal labels are src/features/confirmation/utils/meal-options.ts.
 *
 * When that copy changes, change it here and re-render.
 */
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

export const ASK_MEAL = 'האם מישהו מכם צריך מנה מיוחדת?';
export const MEAL_YES = 'כן';
export const MEAL_NO = 'לא, תודה';

export const ASK_MEAL_TYPE = 'איזו מנה מיוחדת?';
export const MEAL_TYPE_BUTTON = 'בחירת מנה';
export const MEAL_OPTIONS = ['צמחונית', 'טבעונית', 'ללא גלוטן', 'כשר למהדרין'];
export const CHOSEN_MEAL = 'טבעונית';

export const ASK_MEAL_COUNT = `כמה מנות ${CHOSEN_MEAL}?`;
export const MEAL_COUNT_BUTTON = 'בחירת מספר';
export const MEAL_COUNT_OPTIONS = ['1', '2'];

export const ASK_MORE = `רשמנו: 1 ${CHOSEN_MEAL}.\nצריך עוד סוג של מנה מיוחדת?`;
export const MORE_MEALS = 'מנה נוספת';
export const DONE = 'זהו, סיימנו';

export const SUMMARY = `תודה! אישרתם הגעה ל${EVENT.occasion} 🎉\n\nמספר אורחים: 2\nמנות מיוחדות: 1 ${CHOSEN_MEAL}`;
export const CHANGE_ANSWER = 'שינוי התשובה';

export const TAGLINE = 'תהנו מהאירוע שלכם, אנחנו נדאג לשאר';
