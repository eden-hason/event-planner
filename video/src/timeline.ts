/**
 * Every beat of the video, in frames at 30fps, timed to the voiceover
 * (public/voiceover.mp3, 36.4s). Each beat lands on the words that describe it:
 *
 * 0-3.3s    "עם קולולו, המוזמנים מאשרים הגעה ישר בצ'אט."
 *           lock screen, the invitation notification drops in and is tapped
 * 3.7-11.1  "ההזמנה שלכם מגיעה ישר לוואטסאפ ... עם כפתור אחד לאישור הגעה."
 *           the invitation, zooming in on its buttons for the last phrase
 * 11.5-16.9 "לחיצה על הכפתור שבתוך ההודעה, כמה מגיעים, וכל שאלה שתבחרו, כמו הסעה."
 *           the tap, typing 2, the transportation question answered כן
 * 17.3-20.2 "ואפשר לשנות את התשובה בכל עת, בלחיצה אחת."
 *           the summary, its "שינוי התשובה" button pulsing
 * 20.6-23   "והאישור מתעדכן בזמן אמת באפליקציה."
 *           cut to the host's guest list, the row flips to confirmed
 * 23.4-31.8 "ואתם רואים כל שלב: ההודעה נשלחה, נמסרה, נקראה, אושרה. שקיפות מלאה..."
 *           the row opens into its delivery timeline, each step on its word
 * 32.3-36.1 "קולולו. תהנו מהאירוע שלכם, אנחנו נדאג לשאר."
 *           end card
 *
 * Times come from the pauses in the audio (ffmpeg -af silencedetect).
 * Regenerating the voiceover means retiming these.
 */
export const FPS = 30;
export const DURATION = 1116;

const s = (seconds: number) => Math.round(seconds * FPS);

export const T = {
  notificationIn: s(0.4),
  notificationTap: s(2.6),
  appOpen: s(2.9),

  invitation: s(3.25),
  zoomIn: s(9.3),
  tapComing: s(12.4),
  askCount: s(13.0),
  tapInput: s(13.5),
  typed: s(13.85),
  tapSend: s(14.2),
  askTransport: s(14.75),
  tapTransportYes: s(16.25),

  summary: s(17.1),
  changeHint: s(19.25),

  hostIn: s(20.3),
  rowFlip: s(21.4),
  expand: s(23.3),
  timelineSteps: [s(25.15), s(26.3), s(27.25), s(28.25), s(28.75)],

  endCardIn: s(31.85),
  endCardLine: s(32.95),
} as const;
