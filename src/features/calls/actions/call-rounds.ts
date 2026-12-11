'use server';

import { assertAdmin } from '@/lib/supabase/admin';
import { createServiceClient } from '@/lib/supabase/service';
import { pageAll } from '@/lib/supabase/row-cap';
import { ADMIN_TIME_ZONE } from '@/lib/date-time';
import { revalidateOutreach } from '@/features/schedules/services/revalidate-outreach';
import { loadOutsidePackageIds } from '@/features/billing/services';
import { inAudience } from '@/features/schedules/utils/audience';

export type StartCallRoundResult = {
  success: boolean;
  message: string;
  roundId?: string;
  eventId?: string;
};

export type DeleteCallRoundResult = { success: boolean; message: string };

/**
 * Starts a planned round: claims the plan and writes a log row for everyone it targets
 * now. That is where the round starts, not a fixed list: while it is open its audience
 * is live (ADR 0062, see `buildRoundRoster`), and only one round per Event may be open.
 *
 * The claim is an optimistic `status IS NULL -> 'sent'` update rather than a
 * read-then-write, so two Operators clicking Start at the same moment cannot
 * both get a round - one of them updates zero rows and is told so. The partial
 * unique index `call_rounds_schedule_id_key` is the backstop underneath it.
 *
 * `sent_at` is written explicitly rather than left to the
 * auto_set_schedule_sent_at trigger: that trigger tests `OLD.status != 'sent'`,
 * which is NULL rather than true when the old status is NULL, so it never fires
 * on exactly this transition.
 */
export async function startCallRound(scheduleId: string): Promise<StartCallRoundResult> {
  const operatorId = await assertAdmin();
  const supabase = createServiceClient();

  try {
    const { data: plan, error: planError } = await supabase
      .from('schedules')
      .select('id, event_id, target_status, status, schedule_types!inner(execution_kind), events!inner(plan_includes_calls)')
      .eq('id', scheduleId)
      .single();

    if (planError || !plan) {
      return { success: false, message: 'התוכנית הזו כבר לא קיימת' };
    }

    const type = (
      Array.isArray(plan.schedule_types) ? plan.schedule_types[0] : plan.schedule_types
    ) as { execution_kind: string } | null;

    if (type?.execution_kind !== 'phone_call') {
      return { success: false, message: 'התזמון הזה הוא לא סבב שיחות' };
    }
    if (plan.status === 'cancelled') {
      return { success: false, message: 'התוכנית הזו בוטלה' };
    }
    if (plan.status === 'sent') {
      return { success: false, message: 'הסבב הזה כבר התחיל' };
    }

    // A plan made before the Event paid for WhatsApp, or handed back by deleting its round,
    // is not called: that Plan has no Call Rounds (ADR 0034).
    const event = (Array.isArray(plan.events) ? plan.events[0] : plan.events) as
      | { plan_includes_calls: boolean }
      | null;
    if (!event?.plan_includes_calls) {
      return { success: false, message: 'החבילה של האירוע הזה לא כוללת סבבי שיחות' };
    }

    // One open Call Round per Event (ADR 0062): its audience is live, so a newcomer
    // needs one place to go. The partial unique index is the backstop for a race.
    const blocker = await openRoundBlocking(supabase, plan.event_id, null);
    if (blocker) return { success: false, message: blocker };

    const { data: claimed, error: claimError } = await supabase
      .from('schedules')
      .update({ status: 'sent', sent_at: new Date().toISOString() })
      .eq('id', scheduleId)
      .is('status', null)
      .select('id')
      .maybeSingle();

    if (claimError) {
      console.error('Failed to claim call plan:', claimError);
      return { success: false, message: 'לא הצלחנו להתחיל את הסבב' };
    }
    if (!claimed) {
      return { success: false, message: 'הסבב הזה כבר התחיל' };
    }

    // The audience is the plan's own target_status, never a hardcoded 'pending': a
    // seating round targets confirmed records. Read the way the send engine reads a
    // target, so 'not_declined' means what it says. Paged: an Event can hold more Guest Records than PostgREST's 1,000-row cap.
    const [guestsResult, outsideIds] = await Promise.all([
      pageAll<{ id: string; rsvp_status: string | null }>((from, to) =>
        supabase
          .from('guests')
          .select('id, rsvp_status')
          .eq('event_id', plan.event_id)
          .order('id')
          .range(from, to),
      ).then(
        (rows) => ({ data: rows, error: null }),
        (error: unknown) => ({ data: null, error }),
      ),
      loadOutsidePackageIds(supabase, plan.event_id),
    ]);
    const guestsError = guestsResult.error;
    const targeted = guestsResult.data?.filter((guest) =>
      inAudience(plan.target_status, guest.rsvp_status ?? 'pending'),
    );

    if (guestsError) {
      await releasePlan(supabase, scheduleId);
      console.error('Failed to read the round audience:', guestsError);
      return { success: false, message: 'לא הצלחנו להתחיל את הסבב' };
    }
    if (!outsideIds) {
      await releasePlan(supabase, scheduleId);
      return { success: false, message: 'לא הצלחנו לבדוק את חבילת הרשומות' };
    }

    // A call is a send like any other, so a round calls only Guest Records inside the
    // Record Package (ADR 0027). The rest are left out, not called.
    const guests = (targeted ?? []).filter((guest) => !outsideIds.has(guest.id));
    const leftOut = (targeted?.length ?? 0) - guests.length;

    // A plan may be made before there is anyone to call (the audience is taken
    // here, at Start), but a round with an empty roster would sit "in progress"
    // with nothing to work. Refuse it and hand the plan back unstarted.
    if (!guests.length) {
      await releasePlan(supabase, scheduleId);
      return {
        success: false,
        message: leftOut
          ? 'אין את מי להתקשר: כל הרשומות בקהל היעד מחוץ לחבילת הרשומות'
          : 'אין את מי להתקשר: אין עדיין רשומות אורחים בקהל היעד',
      };
    }

    const { data: round, error: roundError } = await supabase
      .from('call_rounds')
      .insert({
        event_id: plan.event_id,
        schedule_id: scheduleId,
        started_by: operatorId,
        completed_at: null,
      })
      .select('id')
      .single();

    if (roundError || !round) {
      await releasePlan(supabase, scheduleId);
      if (roundError?.code === '23505') {
        return { success: false, message: 'סבב שיחות אחר באירוע הזה כבר פתוח. צריך לסיים אותו קודם' };
      }
      console.error('Failed to create the round:', roundError);
      return { success: false, message: 'לא הצלחנו להתחיל את הסבב' };
    }

    const { error: logsError } = await supabase.from('call_logs').insert(
      guests.map((guest) => ({ round_id: round.id, guest_id: guest.id })),
    );
    if (logsError) {
      // The round exists but has no roster, which is worse than no round at
      // all - it would sit "in progress" with nothing to call.
      await supabase.from('call_rounds').delete().eq('id', round.id);
      await releasePlan(supabase, scheduleId);
      console.error('Failed to write the round audience:', logsError);
      return { success: false, message: 'לא הצלחנו להתחיל את הסבב' };
    }

    revalidateOutreach(plan.event_id);

    return {
      success: true,
      message:
        `הסבב התחיל עם ${guests.length === 1 ? 'רשומת אורח אחת' : `${guests.length} רשומות אורחים`}` +
        (leftOut ? `, ${leftOut} מחוץ לחבילת הרשומות לא נכללו` : ''),
      roundId: round.id,
      eventId: plan.event_id,
    };
  } catch (error) {
    console.error('startCallRound failed:', error);
    return { success: false, message: 'לא הצלחנו להתחיל את הסבב' };
  }
}

/**
 * Deletes a round and returns its plan to `status = NULL`, so the plan stays
 * restartable rather than frozen as a phantom send. This exists purely to undo
 * a misclick on Start, which is why Start is a separate confirmed act.
 *
 * Releasing a claimed plan is only possible because
 * `prevent_sent_schedule_mutation` was narrowed to message schedules in
 * migration 20260814000000 - a sent message really is immutable, a claimed call
 * plan is not.
 */
export async function deleteCallRound(roundId: string): Promise<DeleteCallRoundResult> {
  await assertAdmin();
  const supabase = createServiceClient();

  try {
    const { data: round, error: roundError } = await supabase
      .from('call_rounds')
      .select('id, event_id, schedule_id')
      .eq('id', roundId)
      .single();

    if (roundError || !round) {
      return { success: false, message: 'הסבב הזה כבר לא קיים' };
    }

    // call_logs cascade on the round's delete.
    const { error: deleteError } = await supabase
      .from('call_rounds')
      .delete()
      .eq('id', roundId);

    if (deleteError) {
      console.error('Failed to delete the round:', deleteError);
      return { success: false, message: 'מחיקת הסבב נכשלה' };
    }

    if (round.schedule_id) await releasePlan(supabase, round.schedule_id);

    revalidateOutreach(round.event_id);
    return { success: true, message: 'הסבב נמחק, אפשר להתחיל את התוכנית מחדש' };
  } catch (error) {
    console.error('deleteCallRound failed:', error);
    return { success: false, message: 'מחיקת הסבב נכשלה' };
  }
}

type ServiceClient = ReturnType<typeof createServiceClient>;

/**
 * Why a round cannot be opened on this Event right now: another one is open (ADR 0062).
 * Names that round, so the Operator knows which one to finish. Null when nothing blocks.
 */
async function openRoundBlocking(
  supabase: ServiceClient,
  eventId: string,
  exceptRoundId: string | null,
): Promise<string | null> {
  let query = supabase
    .from('call_rounds')
    .select('id, created_at')
    .eq('event_id', eventId)
    .is('completed_at', null);
  if (exceptRoundId) query = query.neq('id', exceptRoundId);

  const { data, error } = await query.limit(1).maybeSingle();
  if (error) {
    console.error('Failed to check for an open round:', error);
    return 'לא הצלחנו לבדוק אם יש סבב פתוח';
  }
  if (!data) return null;

  const started = new Intl.DateTimeFormat('he-IL', {
    timeZone: ADMIN_TIME_ZONE,
    day: 'numeric',
    month: 'numeric',
  }).format(new Date(data.created_at));
  return `סבב השיחות שהתחיל ב-${started} עדיין פתוח. צריך לסיים אותו קודם`;
}

/** Returns a claimed plan to unstarted. Never call this on a message schedule. */
async function releasePlan(supabase: ServiceClient, scheduleId: string) {
  const { error } = await supabase
    .from('schedules')
    .update({ status: null, sent_at: null })
    .eq('id', scheduleId);

  if (error) console.error('Failed to release call plan:', error);
}

/**
 * Round Completion is a deliberate act, never derived. A round with unreachable
 * guests would otherwise sit in progress forever, and deriving completion from
 * "every log has an outcome" would mark a round done that nobody finished.
 */
export async function finishCallRound(roundId: string): Promise<DeleteCallRoundResult> {
  return setRoundCompletion(roundId, new Date().toISOString(), 'הסבב הסתיים');
}

/**
 * Reopens a finished round, because finishing early is an easy mistake to make - unless
 * another round on the Event is open by now (ADR 0062).
 */
export async function reopenCallRound(roundId: string): Promise<DeleteCallRoundResult> {
  await assertAdmin();
  const supabase = createServiceClient();

  const { data: round } = await supabase
    .from('call_rounds')
    .select('event_id')
    .eq('id', roundId)
    .maybeSingle();
  if (!round) return { success: false, message: 'הסבב הזה כבר לא קיים' };

  const blocker = await openRoundBlocking(supabase, round.event_id, roundId);
  if (blocker) return { success: false, message: blocker };

  return setRoundCompletion(roundId, null, 'הסבב נפתח מחדש');
}

async function setRoundCompletion(
  roundId: string,
  completedAt: string | null,
  message: string,
): Promise<DeleteCallRoundResult> {
  await assertAdmin();
  const supabase = createServiceClient();

  try {
    const { data: round, error } = await supabase
      .from('call_rounds')
      .update({ completed_at: completedAt, updated_at: new Date().toISOString() })
      .eq('id', roundId)
      .select('event_id')
      .maybeSingle();

    if (error?.code === '23505') {
      return { success: false, message: 'סבב שיחות אחר באירוע הזה כבר פתוח. צריך לסיים אותו קודם' };
    }
    if (error || !round) {
      console.error('Failed to change round completion:', error);
      return { success: false, message: 'עדכון הסבב נכשל' };
    }

    revalidateOutreach(round.event_id);
    return { success: true, message };
  } catch (error) {
    console.error('setRoundCompletion failed:', error);
    return { success: false, message: 'עדכון הסבב נכשל' };
  }
}
