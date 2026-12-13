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
 * Wording names the Event through the approaching line, which agrees with
 * every Event type ("החתונה של ... מתקרבת"), and never the venue, even when the
 * Event has one. Header: its own image, its own video or none.
 */
export const SAVE_THE_DATE_KULULU_BODY: readonly BodyPart[] = [
  'שמרו את התאריך 🗓️\n\nמשפחה וחברים יקרים,\nשמחים לשתף ש',
  valueVariable('approachingLine'),
  ' 🎉\n\n📅 ',
  valueVariable('eventDate'),
  '\n\nנשמח לראותכם ❤️',
];

export const SAVE_THE_DATE_WRAPPER = {
  opening: 'שמרו את התאריך 🗓️',
  closing: 'להוספה ליומן 👇',
} as const;

export const saveTheDateStage: StageDefinition<SaveTheDateShape> = {
  kululuBody: () => SAVE_THE_DATE_KULULU_BODY,
  wrapper: () => SAVE_THE_DATE_WRAPPER,
  buttons: () => [CALENDAR_BUTTON],
  submittedCategory: { kululu: 'MARKETING', personal: 'MARKETING' },
};
