import { rsvpPresentation } from '@/features/guests';
import type { CallOutcome } from '../types';

/**
 * How a Call Outcome looks. The module owns *which hue means which outcome*;
 * each surface still chooses its own affordance - the Owner's results table
 * renders chips, the Back Office renders an idle/recorded button pair.
 *
 * Confirmed and declined deliberately borrow the RSVP vocabulary, because that
 * is what they become: a Call Outcome of confirmed or declined carries straight
 * through to the Guest's RSVP.
 */

export interface CallOutcomePresentation {
  /** Tint plus text that clears 4.5:1 on it. */
  chip: string;
  /** Solid fill plus its own foreground, for the recorded outcome. */
  filled: string;
  /** 500-level, for icons and dots. Graphics only, not words. */
  accent: string;
  /** Strong text on the page background. Safe for words. */
  text: string;
}

const NEUTRAL: CallOutcomePresentation = {
  chip: 'bg-muted text-muted-foreground',
  filled: 'bg-muted-foreground text-background',
  accent: 'text-muted-foreground',
  text: 'text-muted-foreground',
};

const WRONG_NUMBER: CallOutcomePresentation = {
  chip: 'bg-warning-tint text-warning-strong',
  filled: 'bg-warning-strong text-background',
  accent: 'text-warning',
  text: 'text-warning-strong',
};

const PRESENTATION: Record<CallOutcome, CallOutcomePresentation> = {
  confirmed: {
    chip: rsvpPresentation('confirmed').chip,
    filled: 'bg-rsvp-confirmed-strong text-background',
    accent: rsvpPresentation('confirmed').accent,
    text: rsvpPresentation('confirmed').text,
  },
  declined: {
    chip: rsvpPresentation('declined').chip,
    filled: 'bg-rsvp-declined-strong text-background',
    accent: rsvpPresentation('declined').accent,
    text: rsvpPresentation('declined').text,
  },
  /*
   * No answer is neutral: it is the absence of an answer, not a fourth kind of
   * answer, and amber is what the RSVP column already uses for a guest who is
   * still pending - the two sit side by side in the Owner's results list.
   */
  no_answer: NEUTRAL,
  /*
   * Not connected and wrong person say nothing about the Guest, only that the
   * number is wrong (ADR 0061): the Owner has something to fix, so they take
   * the warning hue rather than an RSVP one.
   */
  not_connected: WRONG_NUMBER,
  wrong_person: WRONG_NUMBER,
};

export function callOutcomePresentation(
  outcome: CallOutcome | null,
): CallOutcomePresentation {
  return outcome ? PRESENTATION[outcome] : NEUTRAL;
}
