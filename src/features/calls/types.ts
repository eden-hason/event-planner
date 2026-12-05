// View-model types for the calls feature.
// These are not Zod-backed DB schemas - use schemas/ for those.

export const CALL_OUTCOMES = [
  'no_answer',
  'confirmed',
  'declined',
  'not_connected',
  'wrong_person',
] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];

/**
 * The two outcomes that say the number is wrong rather than anything about the
 * Guest (ADR 0061): the line is dead, or it rings someone else. Neither moves
 * the RSVP; each makes the number a Dead Number or a Wrong Person.
 */
export const WRONG_NUMBER_OUTCOMES = ['not_connected', 'wrong_person'] as const;
export type WrongNumberOutcome = (typeof WRONG_NUMBER_OUTCOMES)[number];

export function isWrongNumberOutcome(
  outcome: CallOutcome | null | undefined,
): outcome is WrongNumberOutcome {
  return outcome === 'not_connected' || outcome === 'wrong_person';
}

// A round is in progress until whoever ran it declares it over. Derived
// completion would leave a round with unreachable guests amber forever.
export type CallRoundStatus = 'in_progress' | 'completed';

export type CallRoundSummary = {
  id: string;
  /**
   * The phone_call schedule this round executes. Every round has one - the
   * migration backfilled the legacy ones - but the column stays nullable as an
   * escape hatch, so readers must handle its absence.
   */
  scheduleId: string | null;
  /**
   * Deprecated. Ordering and labelling come from the linked plan; null on
   * anything created after 2026-08-14.
   */
  roundNumber: number | null;
  createdAt: string;
  completedAt: string | null;
  status: CallRoundStatus;
  total: number;
  awaiting: number;
  confirmed: number;
  declined: number;
  noAnswer: number;
  /** Calls that found the number dead or someone else's, together */
  wrongNumber: number;
};

/**
 * One guest's row in a round, as the Owner sees it.
 *
 * Carries both the call outcome and the guest's RSVP status right now: a
 * guest snapshotted into the round can confirm by WhatsApp the next day and
 * be correctly skipped, leaving `outcome` null forever. Showing the outcome
 * alone would read as "your planner never called 12 people".
 *
 * Deliberately without `calledBy` - which operator placed the call is internal.
 * See the column grants in 20260811000000_call_rounds_owner_visibility.sql and
 * 20260817000001_call_log_notes_visible_to_owner.sql.
 */
export type CallRoundGuestRow = {
  guestId: string;
  guestName: string;
  /** The number on the guest record, as stored (E.164); null when there is none */
  phone: string | null;
  outcome: CallOutcome | null;
  currentRsvpStatus: 'pending' | 'confirmed' | 'declined';
  /** Headcount on the guest record - one record can cover a whole family */
  amount: number;
  /**
   * What the caller learned on the phone, written by the operator running the
   * round. Host-facing since 2026-08-17; null on most rows, since a note is
   * only worth writing when the call turned up something.
   */
  notes: string | null;
};

/**
 * People a round's records cover, per outcome, as opposed to the records
 * themselves. The round confirming 8 records can mean 20 people through the
 * door, and that is the number the Owner is actually planning against.
 */
export type CallRoundPeople = {
  confirmed: number;
  declined: number;
  noAnswer: number;
  wrongNumber: number;
  awaiting: number;
};

export type CallRoundResults = {
  summary: Pick<
    CallRoundSummary,
    'total' | 'awaiting' | 'confirmed' | 'declined' | 'noAnswer' | 'wrongNumber'
  >;
  people: CallRoundPeople;
  /**
   * When an Operator last recorded an outcome. The Owner has no live push, so
   * this is the honest answer to "how fresh is this" - null before the first
   * outcome lands.
   */
  lastUpdatedAt: string | null;
  guests: CallRoundGuestRow[];
};
