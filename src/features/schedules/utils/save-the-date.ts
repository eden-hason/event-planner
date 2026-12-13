/**
 * The Save the Date's order rule (ADR 0064), pure so the Owner's save and its
 * tests read one rule. The database enforces the same one
 * (20261213000000_save_the_date.sql); this says it in the Owner's words first.
 */

export const SAVE_THE_DATE_TYPE_KEY = 'save_the_date';

type DatedRow = { scheduleTypeKey: string; scheduledDate: string | null };

export type SaveTheDateOrderIssue =
  /** The Save the Date would be due at or after the Invitation. */
  | 'save_the_date_after_invitation'
  /** The Invitation would be due at or before the Save the Date. */
  | 'invitation_before_save_the_date';

/**
 * Whether a new Due Time breaks "the Save the Date comes first". Judged only
 * when both are dated: an undated one has not been asked for yet.
 */
export function saveTheDateOrderIssue(params: {
  scheduleTypeKey: string;
  scheduledDate: string;
  siblings: readonly DatedRow[];
}): SaveTheDateOrderIssue | null {
  const at = Date.parse(params.scheduledDate);
  if (!Number.isFinite(at)) return null;
  const times = (key: string) =>
    params.siblings
      .filter((row) => row.scheduleTypeKey === key && row.scheduledDate)
      .map((row) => Date.parse(row.scheduledDate as string))
      .filter(Number.isFinite);

  if (params.scheduleTypeKey === SAVE_THE_DATE_TYPE_KEY) {
    const invitations = times('invitation');
    if (invitations.length && at >= Math.min(...invitations)) {
      return 'save_the_date_after_invitation';
    }
  } else if (params.scheduleTypeKey === 'invitation') {
    const saveTheDates = times(SAVE_THE_DATE_TYPE_KEY);
    if (saveTheDates.length && at <= Math.max(...saveTheDates)) {
      return 'invitation_before_save_the_date';
    }
  }
  return null;
}
