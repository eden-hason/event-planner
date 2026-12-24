import { KULULU_WHATSAPP_NUMBER } from '@/lib/config/contact';
import { formatPhone } from '@/lib/phone';
import { whatsappChatUrl } from '@/lib/whatsapp';
import type { MomentsOrder } from '../types';
import { getMomentsStyle } from './styles';
import { formatWeddingDate } from './wedding-date';

/**
 * The first line of every order. Fixed, so the team can tell an order from any
 * other chat on Kululu's line at a glance.
 */
export const ORDER_TAG_LINE = '🎬 הזמנת סרטון Save the Date';

/** The message an order opens with: the tag line, then a line per field */
export function buildOrderMessage(order: MomentsOrder): string {
  return [
    ORDER_TAG_LINE,
    '',
    `סגנון: ${getMomentsStyle(order.style).name}`,
    `שם הכלה: ${order.brideName.trim()}`,
    `שם החתן: ${order.groomName.trim()}`,
    `תאריך החתונה: ${formatWeddingDate(order.weddingDate)}`,
    `טלפון: ${formatPhone(order.phone)}`,
  ].join('\n');
}

/** Opens Kululu's WhatsApp with the order typed in and not yet sent */
export function buildOrderWhatsAppUrl(order: MomentsOrder): string {
  return whatsappChatUrl(KULULU_WHATSAPP_NUMBER, buildOrderMessage(order));
}
