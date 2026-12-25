import { KULULU_WHATSAPP_NUMBER } from '@/lib/config/contact';
import { whatsappChatUrl } from '@/lib/whatsapp';

/** Why a couple writes from their delivery page. The team reads it at a glance */
const OPENINGS = {
  question: 'היי, יש לנו שאלה על הסרטון שלנו',
  correction: 'היי, משהו בסרטון שלנו לא מדויק',
  download: 'היי, לא הצלחנו להוריד את הסרטון שלנו',
  discount: 'היי, הזמנו סרטון Save the Date ונשמח לממש את ההנחה על ניהול האירוע',
  inactive: 'היי, הקישור לסרטון שלנו לא פעיל',
};

/** Opens Kululu's WhatsApp with the reason typed in, and the couple's names when known */
export function videoWhatsAppUrl(reason: keyof typeof OPENINGS, names?: string): string {
  const text = names ? `${OPENINGS[reason]}\n${names}` : OPENINGS[reason];
  return whatsappChatUrl(KULULU_WHATSAPP_NUMBER, text);
}

/**
 * What the team sends the couple with their link, by what the page shows them:
 * that it is waiting for the video, or that the video is there.
 */
export function coupleMessage(
  video: { brideName: string; groomName: string; isReady: boolean },
  link: string,
): string {
  const greeting = `היי ${video.brideName} ו-${video.groomName}`;
  return video.isReady
    ? `${greeting}, הסרטון שלכם מוכן! לצפייה ולהורדה:\n${link}`
    : `${greeting}, התחלנו לעבוד על הסרטון שלכם. כאן הוא יחכה לכם כשיהיה מוכן:\n${link}`;
}
