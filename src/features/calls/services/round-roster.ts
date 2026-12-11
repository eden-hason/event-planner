import type { SupabaseClient } from '@supabase/supabase-js';
import { pageAll } from '@/lib/supabase/row-cap';
import { loadOutsidePackageIds } from '@/features/billing/services';
import type { CallOutcome } from '../types';
import { buildRoundRoster, type RoundRoster } from '../utils/round-roster';

export type RosterGuest = {
  id: string;
  name: string | null;
  phone_number: string | null;
  rsvp_status: string | null;
  amount: number | null;
  needs_transportation: boolean | null;
};

export type RosterLog = {
  round_id: string;
  guest_id: string;
  outcome: CallOutcome | null;
  notes: string | null;
  updated_at: string;
};

export type RosterRound = { id: string; targetStatus: string | null; open: boolean };

export type LoadedRoundRoster = RoundRoster<RosterGuest, RosterLog>;

// Never `called_by`: it is revoked from the Owner's role, and this runs as the Owner too.
const GUEST_COLUMNS = 'id, name, phone_number, rsvp_status, amount, needs_transportation';
const LOG_COLUMNS = 'round_id, guest_id, outcome, notes, updated_at';

/**
 * The live audience of each of an Event's Call Rounds (ADR 0062), keyed by round id.
 *
 * Takes its client as a parameter and does not authorize, so the Back Office (service
 * role) and the Owner (RLS) read the same answer. Throws on a failed read: a roster
 * missing half its Guests would report progress that is not true.
 */
export async function loadRoundRosters(
  supabase: SupabaseClient,
  eventId: string,
  rounds: readonly RosterRound[],
): Promise<Map<string, LoadedRoundRoster>> {
  if (!rounds.length) return new Map();

  const anyOpen = rounds.some((round) => round.open);

  // Paged: one Event can hold more Guest Records, and more logs, than PostgREST's
  // 1,000-row cap.
  const [guests, logs, outsidePackage] = await Promise.all([
    pageAll<RosterGuest>((from, to) =>
      supabase
        .from('guests')
        .select(GUEST_COLUMNS)
        .eq('event_id', eventId)
        .order('id')
        .range(from, to),
    ),
    pageAll<RosterLog>((from, to) =>
      supabase
        .from('call_logs')
        .select(LOG_COLUMNS)
        .in('round_id', rounds.map((round) => round.id))
        .order('id')
        .range(from, to),
    ),
    // Only an open round takes newcomers, and only from inside the package.
    anyOpen ? loadOutsidePackageIds(supabase, eventId) : Promise.resolve(null),
  ]);

  if (anyOpen && !outsidePackage) {
    console.error(`Record Package unavailable for event ${eventId}: open rounds take no newcomers`);
  }

  const logsByRound = new Map<string, RosterLog[]>();
  for (const log of logs) {
    const list = logsByRound.get(log.round_id) ?? [];
    list.push(log);
    logsByRound.set(log.round_id, list);
  }

  return new Map(
    rounds.map((round) => [
      round.id,
      buildRoundRoster({
        guests,
        logs: logsByRound.get(round.id) ?? [],
        targetStatus: round.targetStatus,
        open: round.open,
        outsidePackage,
      }),
    ]),
  );
}
