'use server';

import { getEffectiveClient } from '@/lib/supabase/admin';
import {
  ownerDeliveryOutcome,
  toDeliverySteps,
  toFallbackRow,
  type DeliveryAttemptRow,
  type GuestDeliveryOutcome,
  type GuestInteractionRow,
} from '../utils/delivery-outcome';
import { carriesReadReceipt } from '../utils/hand-delivery';
import type { RsvpAsk } from '../utils/schedule-results';
import { awaitingSmsFallback, stuckWindow } from '../services/send-sms-fallback';
import { deliveryMarketingCapHold, scheduleFactsFrom } from '../utils/marketing-cap-retry';
import { sendingConfig } from '@/lib/config/sending';
import { scheduleFreeze } from '../services/sweep-sms-fallback';

export type {
  GuestDeliveryOutcome,
  GuestDeliveryStep,
  GuestInteractionRow,
} from '../utils/delivery-outcome';

export type ScheduleInteractionData = {
  summary: {
    /**
     * Guest records this schedule could actually be sent to. A record with no
     * usable phone number was never a recipient - the send engine files it as
     * `not_sent` before it ever reaches a channel - so it is left out here, out
     * of `guests` too (unless it answered anyway, through a shared link), and
     * not mentioned: the Guests page is where a missing number gets fixed.
     */
    audience: number;
    reached: number;
    reachedWhatsapp: number;
    reachedSms: number;
    notReached: {
      onItsWay: number;
      smsOnItsWay: number;
      notDelivered: number;
      outsidePackage: number;
    };
    /** Targeted records left out of `audience` because they were outside the package */
    excludedOutsidePackage: number;
    /** Guest records with a WhatsApp read receipt */
    seen: number;
    /**
     * Deliveries that could ever produce a read receipt (WhatsApp, not failed
     * and not skipped). The denominator `seen` is honest against - counting it
     * out of the whole audience would score every SMS guest as unseen.
     */
    seenCapable: number;
    /**
     * `audience` and `reached` counting only the Guests the Schedule asked for an
     * RSVP - every one of them on a Confirmation, only those who had not answered
     * on an Advance Reminder. What every answer rate is read against.
     */
    askedAudience: number;
    askedReached: number;
    /** Guest records that confirmed */
    confirmed: number;
    /** People those records cover - the number that actually seats and bills */
    confirmedGuests: number;
    declined: number;
  };
  guests: GuestInteractionRow[];
};

/** The one field of an attempt's template the RSVP ask is read from. */
type AskedAttempt = { message_templates: { requires_rsvp_ask: boolean } | null };

/** An Event under an SMS Fallback Opt-out, read off an embedded `events` row. */
function smsFallbackOptedOut(row: { events: unknown } | null): boolean {
  const event = row?.events as { sms_fallback_enabled?: boolean } | null | undefined;
  return event?.sms_fallback_enabled === false;
}

export async function getScheduleInteractionData(
  scheduleId: string,
  rsvpAsk: RsvpAsk = 'everyone',
): Promise<ScheduleInteractionData> {
  const { supabase } = await getEffectiveClient();

  const [interactionsResult, deliveriesResult, eventResult] = await Promise.all([
    supabase
      .from('guest_interactions')
      .select(
        'interaction_type, created_at, metadata, guest_id, guests!inner(name, amount, phone_number)',
      )
      .eq('schedule_id', scheduleId)
      .order('created_at', { ascending: false }),
    supabase
      .from('message_deliveries')
      .select(
        'id, guest_id, status, not_sent_reason, sent_at, read_at, delivery_method, guests!inner(name, amount, phone_number, rsvp_status, rsvp_changed_at), message_delivery_attempts(channel, status, error_code, triggered_by, sent_at, delivered_at, read_at, replied_at, created_at, updated_at, message_templates(requires_rsvp_ask))',
      )
      .eq('schedule_id', scheduleId),
    supabase
      .from('schedules')
      .select('schedule_types(key), events!inner(sms_fallback_enabled, event_date)')
      .eq('id', scheduleId)
      .maybeSingle(),
  ]);

  const empty: ScheduleInteractionData = {
    summary: {
      audience: 0,
      reached: 0,
      reachedWhatsapp: 0,
      reachedSms: 0,
      notReached: {
        onItsWay: 0,
        smsOnItsWay: 0,
        notDelivered: 0,
        outsidePackage: 0,
      },
      excludedOutsidePackage: 0,
      seen: 0,
      seenCapable: 0,
      askedAudience: 0,
      askedReached: 0,
      confirmed: 0,
      confirmedGuests: 0,
      declined: 0,
    },
    guests: [],
  };

  if (interactionsResult.error || deliveriesResult.error) {
    console.error(
      'Error fetching schedule interaction data:',
      interactionsResult.error ?? deliveriesResult.error,
    );
    return empty;
  }

  const guestMap = new Map<string, GuestInteractionRow>();
  const rowFor = (
    guestId: string,
    guest: { name: string; amount: number | null; phone_number: string | null },
  ) => {
    let entry = guestMap.get(guestId);
    if (!entry) {
      entry = {
        guestId,
        guestName: guest.name,
        phone: guest.phone_number ?? undefined,
        steps: [],
        delivery: null,
        seen: false,
        amount: guest.amount ?? 1,
      };
      guestMap.set(guestId, entry);
    }
    return entry;
  };

  let seenCapable = 0;
  const seenCapableIds = new Set<string>();

  const deliveryRows = deliveriesResult.data ?? [];
  const fallbackRows = deliveryRows.map((row) =>
    toFallbackRow(
      { id: row.id as string, status: row.status, guest_id: row.guest_id as string },
      row.guests as unknown as {
        name: string;
        phone_number: string | null;
        rsvp_status: string | null;
        rsvp_changed_at: string | null;
      },
      (row.message_delivery_attempts as DeliveryAttemptRow[] | null) ?? [],
    ),
  );
  const scheduleFacts = scheduleFactsFrom(eventResult.data);
  const { sendWindow } = sendingConfig();
  const now = new Date();
  const capHold = new Map(
    fallbackRows.map(
      (row) => [row.id, deliveryMarketingCapHold(row, scheduleFacts, sendWindow, now)] as const,
    ),
  );
  const smsComing = awaitingSmsFallback(
    fallbackRows.filter((row) => capHold.get(row.id) === null),
    {
      frozen: scheduleFreeze(
        deliveryRows.flatMap(
          (row) => (row.message_delivery_attempts as DeliveryAttemptRow[] | null) ?? [],
        ),
      ).frozen,
      optedOut: smsFallbackOptedOut(eventResult.data),
      window: stuckWindow(),
    },
  );

  for (const row of deliveryRows) {
    const guest = row.guests as unknown as {
      name: string;
      amount: number | null;
      phone_number: string | null;
    };
    const entry = rowFor(row.guest_id as string, guest);
    entry.delivery = ownerDeliveryOutcome(
      {
        status: row.status,
        delivery_method: row.delivery_method,
        not_sent_reason: (row.not_sent_reason as string | null) ?? null,
      },
      capHold.get(row.id as string) ?? null,
      smsComing.has(row.id as string),
    );
    entry.sentAt = (row.sent_at as string | null) ?? undefined;
    const attempts = row.message_delivery_attempts as unknown as
      | (DeliveryAttemptRow & AskedAttempt)[]
      | null;
    entry.steps = toDeliverySteps(attempts);
    // Asked when any message to this Guest carried the RSVP ask - the pending
    // Guests' row of the family (resolve-reminder-templates, templateForGuest).
    if (
      rsvpAsk === 'pending' &&
      !attempts?.some((attempt) => attempt.message_templates?.requires_rsvp_ask)
    ) {
      entry.notAsked = true;
    }
    // `read` is the only status carrying a receipt, and only some Deliveries
    // can carry one - never an SMS or a Hand Delivery.
    if (carriesReadReceipt(entry)) {
      seenCapable++;
      seenCapableIds.add(entry.guestId);
      if (row.status === 'read') {
        entry.seen = true;
        entry.seenAt = (row.read_at as string | null) ?? undefined;
      }
    }
  }

  for (const row of interactionsResult.data ?? []) {
    const guest = row.guests as unknown as {
      name: string;
      amount: number | null;
      phone_number: string | null;
    };
    const entry = rowFor(row.guest_id as string, guest);
    const meta = row.metadata as {
      guestCount?: number;
      mealCounts?: Record<string, number>;
    } | null;

    if (
      (row.interaction_type === 'rsvp_confirm' ||
        row.interaction_type === 'rsvp_decline') &&
      !entry.response
    ) {
      entry.response = row.interaction_type as 'rsvp_confirm' | 'rsvp_decline';
      // An answer counts wherever it came from, a shared link included.
      delete entry.notAsked;
      entry.respondedAt = row.created_at;
      entry.guestCount = meta?.guestCount;
      entry.mealCounts = meta?.mealCounts;
    } else if (
      (row.interaction_type === 'rsvp_confirm' ||
        row.interaction_type === 'rsvp_decline') &&
      entry.response &&
      !entry.previousAnswer
    ) {
      // Newest first, so the second answer is the one the latest replaced. A
      // run of steps is already one row (answer-run), so this is a real change:
      // the other response, or the same one given again later.
      const previous = {
        response: row.interaction_type as 'rsvp_confirm' | 'rsvp_decline',
        guestCount: meta?.guestCount,
        at: row.created_at as string,
      };
      if (
        previous.response !== entry.response ||
        previous.guestCount !== entry.guestCount
      ) {
        entry.previousAnswer = previous;
      }
    }
  }

  // A guest who answered opened the message, receipt or not: WhatsApp sends no
  // read status for anyone with Read receipts turned off in their privacy
  // settings. Left unseen, the table showed confirmed guests as never having
  // read the invitation. `seenAt` stays empty - there is no read time to show.
  for (const guestId of seenCapableIds) {
    const entry = guestMap.get(guestId);
    if (entry?.response && !entry.seen) entry.seen = true;
  }

  // No phone number, no recipient: dropped from the results altogether. One who
  // answered anyway (a shared link) stays, so the answer is not lost.
  const guests = Array.from(guestMap.values()).filter(
    (g) => g.delivery !== 'no_phone' || g.response,
  );
  const withDelivery = guests.filter((g) => g.delivery !== null);
  const count = (outcome: GuestDeliveryOutcome) =>
    withDelivery.filter((g) => g.delivery === outcome).length;
  const confirmedGuestRecords = guests.filter(
    (g) => g.response === 'rsvp_confirm',
  );

  const noPhone = count('no_phone');
  const outsidePackage = count('outside_package');
  // A Dead Number or Wrong Person was never sent to (ADR 0061): listed, and left out
  // of the audience like a record outside the package.
  const numberProblems = count('dead_number') + count('wrong_person');
  const asked = withDelivery.filter((g) => !g.notAsked);
  const askedCount = (outcome: GuestDeliveryOutcome) =>
    asked.filter((g) => g.delivery === outcome).length;

  const summary = {
    audience: withDelivery.length - noPhone - outsidePackage - numberProblems,
    reached: count('whatsapp') + count('sms'),
    reachedWhatsapp: count('whatsapp'),
    reachedSms: count('sms'),
    notReached: {
      onItsWay: count('on_its_way'),
      smsOnItsWay: count('sms_on_its_way'),
      notDelivered: count('not_delivered'),
      outsidePackage,
    },
    excludedOutsidePackage: outsidePackage,
    seen: guests.filter((g) => g.seen).length,
    seenCapable,
    askedAudience:
      asked.length -
      askedCount('no_phone') -
      askedCount('outside_package') -
      askedCount('dead_number') -
      askedCount('wrong_person'),
    askedReached: askedCount('whatsapp') + askedCount('sms'),
    confirmed: confirmedGuestRecords.length,
    confirmedGuests: confirmedGuestRecords.reduce(
      (sum, g) => sum + g.amount,
      0,
    ),
    declined: guests.filter((g) => g.response === 'rsvp_decline').length,
  };

  // Responded first, then seen, then reached, then not reached
  guests.sort((a, b) => {
    const rank = (g: GuestInteractionRow) =>
      g.response
        ? 0
        : g.seen
          ? 1
          : g.delivery === 'whatsapp' || g.delivery === 'sms'
            ? 2
            : 3;
    return rank(a) - rank(b);
  });

  return { summary, guests };
}
