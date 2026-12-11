import { getEffectiveClient } from '@/lib/supabase/admin';

import type {
  CallOutcome,
  CallRoundGuestRow,
  CallRoundResults,
  CallRoundSummary,
} from '../types';
import { isWrongNumberOutcome } from '../types';
import { peopleByOutcome } from '../utils/round-results';
import { loadRoundRosters } from '../services/round-roster';

function summarise(logs: { outcome: CallOutcome | null }[]) {
  return {
    total: logs.length,
    awaiting: logs.filter((l) => !l.outcome).length,
    confirmed: logs.filter((l) => l.outcome === 'confirmed').length,
    declined: logs.filter((l) => l.outcome === 'declined').length,
    noAnswer: logs.filter((l) => l.outcome === 'no_answer').length,
    wrongNumber: logs.filter((l) => isWrongNumberOutcome(l.outcome)).length,
  };
}

type RoundRow = {
  id: string;
  event_id: string;
  schedule_id: string | null;
  round_number: number | null;
  created_at: string;
  completed_at: string | null;
  schedules: { target_status: string | null } | { target_status: string | null }[] | null;
};

const ROUND_COLUMNS = 'id, event_id, schedule_id, round_number, created_at, completed_at, schedules(target_status)';

function rosterRound(round: RoundRow) {
  const plan = Array.isArray(round.schedules) ? round.schedules[0] : round.schedules;
  return { id: round.id, targetStatus: plan?.target_status ?? null, open: !round.completed_at };
}

/**
 * Call rounds for an event, as the Owner sees them.
 *
 * Goes through the RLS-bound client, so a user without Owner access simply
 * gets an empty list and the schedules page renders no call results at all.
 *
 * Counts are of the round's live audience (ADR 0062): a Guest who answered on
 * their own before being called is left out, and while the round is open a Guest
 * who came to match its target is in.
 *
 * Deliberately unordered: a round is now attached to its planned schedule by
 * `scheduleId`, and the page orders by the plan's date. `round_number` is
 * deprecated and null on anything created after 2026-08-14, so sorting on it
 * would put every new round first.
 */
export async function getCallRoundsForEvent(
  eventId: string,
): Promise<CallRoundSummary[]> {
  const { supabase } = await getEffectiveClient();

  const { data, error } = await supabase
    .from('call_rounds')
    .select(ROUND_COLUMNS)
    .eq('event_id', eventId);

  if (error) {
    console.error('Error fetching call rounds:', error);
    return [];
  }

  const rounds = (data ?? []) as unknown as RoundRow[];
  if (rounds.length === 0) return [];

  let rosters: Awaited<ReturnType<typeof loadRoundRosters>> = new Map();
  try {
    rosters = await loadRoundRosters(supabase, eventId, rounds.map(rosterRound));
  } catch (rosterError) {
    console.error('Error fetching call round audiences:', rosterError);
  }

  return rounds.map((round) => ({
    id: round.id,
    scheduleId: round.schedule_id ?? null,
    roundNumber: round.round_number ?? null,
    createdAt: round.created_at,
    completedAt: round.completed_at ?? null,
    status: round.completed_at ? ('completed' as const) : ('in_progress' as const),
    ...summarise(
      (rosters.get(round.id)?.members ?? []).map((entry) => ({ outcome: entry.log?.outcome ?? null })),
    ),
  }));
}

/**
 * The same rounds, keyed by the phone_call schedule each one executes, so the
 * schedules page can pair a plan with its round in one lookup.
 *
 * The migration backfilled a plan for every pre-existing round, so a round with
 * no `scheduleId` should not exist. One is skipped rather than dropped on the
 * floor silently - if it ever happens, the plan is the thing that went missing.
 */
export async function getCallRoundsByScheduleId(
  eventId: string,
): Promise<Map<string, CallRoundSummary>> {
  const rounds = await getCallRoundsForEvent(eventId);
  const byScheduleId = new Map<string, CallRoundSummary>();

  for (const round of rounds) {
    if (!round.scheduleId) {
      console.error(`Call round ${round.id} has no linked schedule - skipping`);
      continue;
    }
    byScheduleId.set(round.scheduleId, round);
  }

  return byScheduleId;
}

/**
 * Per-guest results for one round, as the Owner sees them: the round's live
 * audience (ADR 0062). A Guest who answered on their own before being called is
 * not part of it, so the Owner's list and total leave them out.
 *
 * Never reads `called_by` - it is revoked from the authenticated role.
 */
export async function getCallRoundResults(
  roundId: string,
): Promise<CallRoundResults> {
  const { supabase } = await getEffectiveClient();

  const empty: CallRoundResults = {
    summary: {
      total: 0,
      awaiting: 0,
      confirmed: 0,
      declined: 0,
      noAnswer: 0,
      wrongNumber: 0,
    },
    people: { confirmed: 0, declined: 0, noAnswer: 0, wrongNumber: 0, awaiting: 0 },
    lastUpdatedAt: null,
    guests: [],
  };

  const { data, error } = await supabase
    .from('call_rounds')
    .select(ROUND_COLUMNS)
    .eq('id', roundId)
    .maybeSingle();

  if (error || !data) {
    if (error) console.error('Error fetching call round:', error);
    return empty;
  }

  const round = data as unknown as RoundRow;
  let members;
  try {
    const rosters = await loadRoundRosters(supabase, round.event_id, [rosterRound(round)]);
    members = rosters.get(round.id)?.members ?? [];
  } catch (rosterError) {
    console.error('Error fetching call round results:', rosterError);
    return empty;
  }

  const guests: CallRoundGuestRow[] = members.map(({ guest, log }) => ({
    guestId: guest.id,
    guestName: guest.name ?? '',
    phone: guest.phone_number || null,
    outcome: log?.outcome ?? null,
    currentRsvpStatus: (guest.rsvp_status ?? 'pending') as CallRoundGuestRow['currentRsvpStatus'],
    amount: guest.amount ?? 1,
    // Empty string and null both mean "nothing to show", so they collapse
    // here rather than in every cell that renders it.
    notes: (log?.notes ?? '').trim() || null,
  }));

  // Reached guests first, then the ones still awaiting a call.
  guests.sort((a, b) => {
    const rank = (g: CallRoundGuestRow) => (g.outcome ? 0 : 1);
    const byRank = rank(a) - rank(b);
    return byRank !== 0 ? byRank : a.guestName.localeCompare(b.guestName);
  });

  // Headcount comes from the guest record rather than the log: a call round
  // records an outcome, not a number of seats, so guests.amount - which
  // recordCallOutcome writes on confirm - is the only place it lives.
  //
  // `updated_at` moves when an outcome or a remark is recorded, and a log row
  // that has never been touched still carries its creation time, so only the
  // rows that have an outcome say anything about freshness.
  const lastUpdatedAt = members
    .filter(({ log }) => log?.outcome)
    .map(({ log }) => log!.updated_at)
    .sort()
    .at(-1) ?? null;

  return {
    summary: summarise(guests),
    people: peopleByOutcome(guests),
    lastUpdatedAt,
    guests,
  };
}
