/**
 * Every beat of the video, in frames at 30fps, timed to the voiceover
 * (public/voiceover.mp3, 35.4s). Each beat lands on the words that describe it:
 *
 * 0-3.3s    "עם קולולו, המוזמנים מאשרים הגעה ישר בצ'אט."
 *           lock screen, the invitation notification drops in and is tapped
 * 3.6-11s   "ההזמנה שלכם מגיעה ישר לוואטסאפ ... עם כפתור אחד לאישור הגעה."
 *           the invitation, zooming in on its buttons for the last phrase
 * 11.4-16.3 "לחיצה על "נגיע בשמחה", כמה מגיעים, וכל שאלה שתבחרו, כמו הסעה."
 *           the tap, typing 2, the transportation question answered כן
 * 16.6-19.5 "ואפשר לשנות את התשובה בכל עת, בלחיצה אחת."
 *           the summary, its "שינוי התשובה" button pulsing
 * 19.9-22.3 "והאישור מתעדכן בזמן אמת באפליקציה."
 *           cut to the host's guest list, the row flips to confirmed
 * 22.7-31s  "ואתם רואים כל שלב: ההודעה נשלחה, נמסרה, נקראה, אושרה. שקיפות מלאה..."
 *           the row opens into its delivery timeline, each step on its word
 * 31.5-35.1 "קולולו. תהנו מהאירוע שלכם, אנחנו נדאג לשאר."
 *           end card
 */
export const FPS = 30;
export const DURATION = 1092;

const s = (seconds: number) => Math.round(seconds * FPS);

export const T = {
  notificationIn: s(0.4),
  notificationTap: s(2.6),
  appOpen: s(2.9),

  invitation: s(3.25),
  zoomIn: s(9.1),
  tapComing: s(12.3),

  askCount: s(13.0),
  tapInput: s(13.35),
  typed: s(13.65),
  tapSend: s(13.95),

  askTransport: s(14.45),
  tapTransportYes: s(15.85),

  summary: s(16.5),
  changeHint: s(18.4),

  hostIn: s(19.5),
  rowFlip: s(20.6),
  expand: s(22.6),
  // נשלחה, נמסרה, נקראה, אושרה on their words, then the transportation step.
  timelineSteps: [s(24.45), s(25.65), s(26.5), s(27.45), s(27.95)],

  endCardIn: s(31.1),
  endCardLine: s(32.2),
} as const;
