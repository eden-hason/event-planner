import type { SupabaseClient } from '@supabase/supabase-js';
import type { NumberProblem } from '../types';
import { toNumberProblemMap } from '../utils/number-problems';

/**
 * Every Guest of an Event whose current number has a Number Problem (ADR 0061),
 * from `public.event_number_problems`. The function is security invoker, so an
 * Owner's client sees what RLS lets it; the send pipeline passes the service
 * client. Null on error, so a caller never reads a failed load as "no problems".
 */
export async function loadNumberProblems(
  supabase: SupabaseClient,
  eventId: string,
): Promise<Map<string, NumberProblem> | null> {
  const { data, error } = await supabase.rpc('event_number_problems', { p_event_id: eventId });
  if (error) {
    console.error('Could not load number problems:', error);
    return null;
  }
  return toNumberProblemMap((data ?? []) as { guest_id: string; problem: string | null }[]);
}
