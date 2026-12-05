import { stopsSending } from '@/features/guests/utils/number-problems';
import type { NumberProblem } from '@/features/guests/types';

type OrderableRow = {
  name: string;
  outcome: string | null;
  numberProblem: NumberProblem | null;
};

/**
 * The Back Office Call Round as the Operator works it (ADR 0061).
 *
 * - A Dead Number or a Wrong Person not called in this round is skipped: a call
 *   already proved the number wrong, and only the Owner editing it brings the
 *   Guest back. One this round called stays, so the outcome can be seen and a
 *   misclick undone.
 * - The worklist puts the not-yet-called first, and among them the Unreachable
 *   by Message: messages do not reach them, so the call is the only way.
 * - Ties go by name, so the order stays put while the Operator works down it.
 */
export function orderCallRoundRows<T extends OrderableRow>(
  rows: readonly T[],
): { worklist: T[]; skipped: T[] } {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, 'he');
  const rank = (row: T) => {
    if (row.outcome) return 2;
    return row.numberProblem === 'unreachable_by_message' ? 0 : 1;
  };

  const skipped = rows.filter((row) => !row.outcome && stopsSending(row.numberProblem));
  const worklist = rows.filter((row) => !skipped.includes(row));

  return {
    worklist: [...worklist].sort((a, b) => rank(a) - rank(b) || byName(a, b)),
    skipped: [...skipped].sort(byName),
  };
}
