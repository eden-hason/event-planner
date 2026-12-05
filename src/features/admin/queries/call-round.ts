'use server';

import { assertAdmin } from '@/lib/supabase/admin';
import { createServiceClient } from '@/lib/supabase/service';
import { pageAll } from '@/lib/supabase/row-cap';
import type { CallOutcome } from '@/features/calls/types';
import type { NumberProblem } from '@/features/guests/types';
import { loadNumberProblems } from '@/features/guests/services/number-problems';
import { orderCallRoundRows } from '../utils/call-round-order';
import { getTestScope } from './test-accounts';
import { eventTitle, scheduleTypeName } from '../utils/labels';

export type RoundGuestRow = {
  guestId: string;
  name: string;
  /** The Operator is about to dial it, so unlike the Owner view this carries it. */
  phone: string | null;
  currentRsvpStatus: 'pending' | 'confirmed' | 'declined';
  outcome: CallOutcome | null;
  notes: string | null;
  amount: number;
  /** The Transportation Question answer: true / false, null when unanswered. */
  needsTransportation: boolean | null;
  /** The current number's Number Problem (ADR 0061), or null */
  numberProblem: NumberProblem | null;
};

export type RoundDetail = {
  id: string;
  eventId: string;
  eventTitle: string;
  /** Catalog name plus positional index, matching the Owner's label */
  title: string;
  startedAt: string;
  completedAt: string | null;
  /** The audience the plan targeted, snapshotted at start */
  targetStatus: string | null;
  /** The Event asks the Transportation Question, so the caller asks it too. */
  askTransportation: boolean;
  /** The Owner's Question Wording for it; null asks Kululu's. */
  transportationWording: string | null;
  /** The worklist: every record to call, and every record this round called */
  guests: RoundGuestRow[];
  /**
   * Not called, because a call already proved the number dead or someone else's
   * (ADR 0061). Out of the worklist until the Owner edits the number.
   */
  skipped: RoundGuestRow[];
};

export async function getRoundDetail(roundId: string): Promise<RoundDetail | null> {
  await assertAdmin();
  const supabase = createServiceClient();
  const test = await getTestScope();

  const { data: round, error } = await supabase
    .from('call_rounds')
    .select('id, event_id, schedule_id, created_at, completed_at, events(title, guests_experience)')
    .eq('id', roundId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!round) return null;
  if (test.eventIds.includes(round.event_id)) return null;

  const event = round.events as unknown as {
    title: string | null;
    guests_experience: {
      ask_transportation?: boolean;
      transportation_wording?: string | null;
    } | null;
  } | null;

  // Label parity with the Owner app: the index runs over every schedule of the
  // type on this event, whatever its status. See brief 3.10.
  let title = scheduleTypeName('phone_call');
  let targetStatus: string | null = null;

  if (round.schedule_id) {
    const { data: plan } = await supabase
      .from('schedules')
      .select('schedule_type_id, target_status, schedule_types(key, name)')
      .eq('id', round.schedule_id)
      .single();

    if (plan) {
      targetStatus = plan.target_status;
      const type = plan.schedule_types as unknown as { key: string | null; name: string | null } | null;
      const baseName = scheduleTypeName(type?.key, type?.name);

      const { data: siblings } = await supabase
        .from('schedules')
        .select('id')
        .eq('event_id', round.event_id)
        .eq('schedule_type_id', plan.schedule_type_id)
        .order('scheduled_date', { ascending: true });

      const list = siblings ?? [];
      title =
        list.length > 1
          ? `${baseName} ${list.findIndex((row) => row.id === round.schedule_id) + 1}`
          : baseName;
    }
  }

  // Paged: a round snapshots every targeted Guest Record, and one Event can hold
  // more than PostgREST's 1,000-row cap.
  const [logs, problems] = await Promise.all([
    pageAll((from, to) =>
      supabase
        .from('call_logs')
        .select('id, guest_id, outcome, notes, guests!inner(name, phone_number, rsvp_status, amount, needs_transportation)')
        .eq('round_id', roundId)
        .order('id')
        .range(from, to),
    ),
    loadNumberProblems(supabase, round.event_id),
  ]);

  const guests: RoundGuestRow[] = logs.map((log) => {
    const guest = log.guests as unknown as {
      name: string | null;
      phone_number: string | null;
      rsvp_status: string | null;
      amount: number | null;
      needs_transportation: boolean | null;
    };

    return {
      guestId: log.guest_id as string,
      name: guest?.name ?? 'רשומה ללא שם',
      phone: guest?.phone_number ?? null,
      currentRsvpStatus: (guest?.rsvp_status ?? 'pending') as RoundGuestRow['currentRsvpStatus'],
      outcome: (log.outcome ?? null) as CallOutcome | null,
      notes: ((log.notes as string | null) ?? '').trim() || null,
      amount: guest?.amount ?? 1,
      needsTransportation: guest?.needs_transportation ?? null,
      // A failed lookup shows every number as fine: the Operator still calls.
      numberProblem: problems?.get(log.guest_id as string) ?? null,
    };
  });

  const ordered = orderCallRoundRows(guests);

  return {
    id: round.id,
    eventId: round.event_id,
    eventTitle: eventTitle(event?.title),
    title,
    startedAt: round.created_at,
    completedAt: round.completed_at,
    targetStatus,
    askTransportation: event?.guests_experience?.ask_transportation ?? false,
    transportationWording: event?.guests_experience?.transportation_wording ?? null,
    guests: ordered.worklist,
    skipped: ordered.skipped,
  };
}
