import { parseMessagePlan, scheduleChannel } from '@/features/schedules/utils/message-plan-kind';
import { getEffectiveClient } from '@/lib/supabase/admin';
import { embeddedOne } from '@/lib/supabase/row-cap';
import { createServiceClient } from '@/lib/supabase/service';
import { loadOutsidePackageIds } from '@/features/billing/services';
import { loadGuestJourneys } from '@/features/schedules/services/guest-journeys';
import { isNumberProblem } from '../utils/number-problems';
import {
  phoneProblemFor,
  pickCatchUpSchedule,
} from '@/features/schedules/utils/catch-up';
import type { CallOutcome } from '@/features/calls';
import type {
  CommunicationSchedule,
  GuestCommunicationInput,
} from '@/features/guests/utils/guest-communication';

type ScheduleRow = {
  id: string;
  status: string | null;
  target_status: string | null;
  scheduled_date: string | null;
  sent_at: string | null;
  dispatched_at: string | null;
  schedule_types: { key: string; execution_kind: string } | null;
  message_templates: { channel: string | null } | null;
};

type CallRow = {
  outcome: CallOutcome | null;
  call_rounds: { schedule_id: string | null } | null;
};

/**
 * Everything the guest drawer's Communication tab needs for one Guest Record:
 * the Event's whole outreach plan, and what each part of it did for this
 * guest. Reads through RLS as the Owner, like the list itself - all but the
 * Record Package, which needs the creator-only payments.
 */
export async function getGuestCommunicationInput(
  guestId: string,
  currentUserId: string | null,
): Promise<GuestCommunicationInput | null> {
  const { supabase } = await getEffectiveClient();

  const { data: guest, error: guestError } = await supabase
    .from('guests')
    .select(
      'id, name, phone_number, rsvp_status, amount, created_at, event_id, rsvp_change_source, rsvp_changed_at, rsvp_changed_by, rsvp_changed_by_name, events!inner(event_date, can_create_schedules, message_plan)',
    )
    .eq('id', guestId)
    .maybeSingle();
  if (guestError) {
    console.error('Error fetching guest for communication:', guestError);
    return null;
  }
  if (!guest) return null;
  const event = embeddedOne(
    guest.events as unknown as {
      event_date: string | null;
      can_create_schedules: boolean;
      message_plan?: string | null;
    } | null,
  );
  const messagePlan = parseMessagePlan(event?.message_plan);

  const [schedules, journeys, calls, outsideIds, numberProblem] = await Promise.all([
    supabase
      .from('schedules')
      .select(
        'id, status, target_status, scheduled_date, sent_at, dispatched_at, schedule_types!inner(key, execution_kind), message_templates(channel)',
      )
      .eq('event_id', guest.event_id),
    loadGuestJourneys(supabase, {
      id: guest.id,
      name: guest.name,
      amount: guest.amount ?? 1,
      phone: guest.phone_number,
    }),
    supabase
      .from('call_logs')
      .select('outcome, call_rounds!inner(schedule_id)')
      .eq('guest_id', guestId),
    // Through the service client, like the Guests page's package line: the
    // payments behind the package are creator-only under RLS (they carry
    // amounts), so a co-owner's own client would see no package and every
    // unreached record as outside it. Reading the guest above through RLS is
    // the access check; only record ids leave the package.
    loadOutsidePackageIds(createServiceClient(), guest.event_id),
    supabase.rpc('guest_number_problem', { p_guest_id: guest.id }),
  ]);

  const failed = schedules.error ?? calls.error;
  if (failed || !journeys) {
    console.error('Error fetching guest communication:', failed);
    return null;
  }

  const scheduleRows = (schedules.data ?? []) as unknown as ScheduleRow[];
  const plan: (CommunicationSchedule & { channel: string | null })[] =
    scheduleRows.map((row) => {
      const type = embeddedOne(row.schedule_types);
      return {
        id: row.id,
        typeKey: type?.key ?? '',
        kind: type?.execution_kind === 'message' ? 'message' : 'call',
        status: row.status,
        targetStatus: row.target_status,
        scheduledDate: row.scheduled_date,
        sentAt: row.sent_at,
        dispatchedAt: row.dispatched_at,
        channel:
          type?.execution_kind === 'message'
            ? scheduleChannel(embeddedOne(row.message_templates)?.channel, messagePlan)
            : (embeddedOne(row.message_templates)?.channel ?? null),
      };
    });
  const catchUp = pickCatchUpSchedule(plan);

  const callsBySchedule = new Map<
    string,
    GuestCommunicationInput['calls'][number]
  >();
  for (const row of (calls.data ?? []) as unknown as CallRow[]) {
    const scheduleId = embeddedOne(row.call_rounds)?.schedule_id;
    if (!scheduleId) continue;
    // One call per round; a round re-run keeps the one with an outcome.
    const existing = callsBySchedule.get(scheduleId);
    if (existing?.outcome && !row.outcome) continue;
    callsBySchedule.set(scheduleId, { scheduleId, outcome: row.outcome });
  }

  return {
    guest: {
      id: guest.id,
      name: guest.name,
      rsvpStatus: guest.rsvp_status,
      amount: guest.amount ?? 1,
      createdAt: guest.created_at,
      rsvpChangeSource: guest.rsvp_change_source ?? null,
      rsvpChangedAt: guest.rsvp_changed_at ?? null,
      rsvpChangedByName: guest.rsvp_changed_by_name ?? null,
      rsvpChangedByCurrentUser:
        !!currentUserId && guest.rsvp_changed_by === currentUserId,
    },
    eventDate: event?.event_date ?? null,
    canSend: event?.can_create_schedules ?? false,
    // Unknown package standing never offers a send (ADR 0027): treated as outside.
    outsidePackage: outsideIds ? outsideIds.has(guest.id) : true,
    schedules: plan,
    deliveries: journeys.deliveries,
    calls: [...callsBySchedule.values()],
    answers: journeys.answers,
    numberProblem: isNumberProblem(numberProblem.data) ? numberProblem.data : null,
    catchUpPhoneProblem: catchUp
      ? phoneProblemFor(catchUp.channel)(guest.phone_number)
      : null,
  };
}
