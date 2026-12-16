/**
 * A short code as it arrived in a guest link, cleaned to the Event's own code.
 *
 * Five of the Personal Message templates were registered on Meta with a
 * literal, URL-encoded `{{1}}` ahead of the real variable
 * (`https://kulu-lu.com/r/%7B%7B1%7D%7D{{1}}`), so their buttons open
 * `/r/%7B%7B1%7D%7DUZUFM6` and the page could not find the Event. Those
 * messages are already on guests' phones and a template's URL cannot be
 * changed after the fact for them, so the routes accept the stray prefix.
 * Next may hand the segment over decoded or not, so both spellings are
 * stripped, as many times as they repeat.
 */
const STRAY_PLACEHOLDER = /^(?:\{\{1\}\}|%7B%7B1%7D%7D)+/i;

export function normalizeShortCode(raw: string): string {
  return raw.trim().replace(STRAY_PLACEHOLDER, '');
}
