import type { SaveTheDateShape } from '../shape';
import {
  CALENDAR_BUTTON,
  valueVariable,
  type BodyPart,
} from '../message-parts';
import type { StageDefinition } from './types';

/**
 * The Save the Date (ADR 0064): announces the Event and its date before the
 * Invitation. Not an Ask, so no RSVP buttons: one calendar button. The Kululu
 * Wording names the hosts through the celebration line, which agrees with
 * every Event type ("נועה ודורון מתחתנים! 💍", "רועי חוגג בר מצווה! 🎉"), and
 * never the venue, even when the Event has one. It opens in English, "Save the
 * Date", as the Personal Message Wrapper does. Header: its own image, its own
 * video or none. Copy set by the Owner on 2026-12-13.
 */
export const SAVE_THE_DATE_KULULU_BODY: readonly BodyPart[] = [
  'Save the Date 💫\n\n',
  valueVariable('celebrationLine'),
  '\n\n📅 ',
  valueVariable('eventDate'),
  '\n\nשריינו את התאריך - מחכים לחגוג אתכם!🥂',
];

export const SAVE_THE_DATE_WRAPPER = {
  opening: 'Save the Date 💫',
  closing: 'להוספה ליומן 👇',
} as const;

export const saveTheDateStage: StageDefinition<SaveTheDateShape> = {
  kululuBody: () => SAVE_THE_DATE_KULULU_BODY,
  wrapper: () => SAVE_THE_DATE_WRAPPER,
  buttons: () => [CALENDAR_BUTTON],
  submittedCategory: { kululu: 'MARKETING', personal: 'MARKETING' },
};
