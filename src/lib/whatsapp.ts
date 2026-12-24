/**
 * A WhatsApp click-to-chat link that opens a chat with `phone` on whatever
 * device the sender is on, with `text` typed in and not yet sent - or an empty
 * chat when there is no text. The number goes as digits alone, with no `+`.
 *
 * It points at api.whatsapp.com/send rather than wa.me: wa.me answers with a
 * redirect that re-encodes the text and mangles every character outside the
 * Basic Multilingual Plane, so the message's emojis (🎉 📅 📍) arrived in the
 * chat as "�". The send endpoint takes the text as given.
 */
export function whatsappChatUrl(phone: string, text: string | null): string {
  const params = new URLSearchParams({ phone: phone.replace(/\D/g, '') });
  if (text) params.set('text', text);
  return `https://api.whatsapp.com/send?${params.toString().replace(/\+/g, '%20')}`;
}
