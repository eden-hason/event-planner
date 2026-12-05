import { NUMBER_PROBLEMS, type NumberProblem } from '../types';

/**
 * Number Problems (ADR 0061) as the app reads them. The rule itself lives in one
 * database function, `public.event_number_problems`; this module only turns its
 * rows into something the send pipeline and the screens can ask.
 */

export function isNumberProblem(value: unknown): value is NumberProblem {
  return NUMBER_PROBLEMS.includes(value as NumberProblem);
}

/** The function's rows, keyed by Guest. A row with an unknown state is dropped. */
export function toNumberProblemMap(
  rows: ReadonlyArray<{ guest_id: string; problem: string | null }>,
): Map<string, NumberProblem> {
  const map = new Map<string, NumberProblem>();
  for (const row of rows) {
    if (isNumberProblem(row.problem)) map.set(row.guest_id, row.problem);
  }
  return map;
}

/**
 * A Dead Number or a Wrong Person: Kululu stops sending to it and leaves it out of
 * Call Rounds until the number is edited. Unreachable by Message does neither - a
 * phone that was off may be back on, and a call is how to reach it.
 */
export function stopsSending(problem: NumberProblem | null | undefined): problem is 'dead_number' | 'wrong_person' {
  return problem === 'dead_number' || problem === 'wrong_person';
}
