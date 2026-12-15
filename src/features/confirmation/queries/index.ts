import { createServiceClient } from '@/lib/supabase/service';
import { embeddedOne } from '@/lib/supabase/row-cap';
import { getVisitorId } from '@/features/auth/queries';
import {
  buildEventTitleParts,
  readEventTypeKey,
  readHostNames,
  EventTypeKeySchema,
} from '@/features/events';
import type { ConfirmationPageData } from '../schemas';
import { parseMealCounts } from '../utils/meal-counts';
import { isRsvpOpen } from '../utils/rsvp-cutoff';
import { rsvpAttachment } from '../utils/rsvp-attachment';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isGuestInvitationToken(token: string): boolean {
  return UUID_REGEX.test(token);
}

/**
 * Every column the RSVP page reads off the event.
 *
 * Never `select('*')`: this is a service-role query behind a public link, so
 * the column list is what keeps user_id, budget and the rest of the row off a
 * page anyone holding a token can open.
 */
const EVENT_COLUMNS = `
  id, title, event_date, ceremony_time, reception_time,
  location, host_details, guests_experience, invitations, event_types (key)
`;

type EventRow = {
  id: string;
  title: string;
  event_date: string;
  ceremony_time: string | null;
  reception_time: string | null;
  location: { name: string; coords?: { lat: number; lng: number } } | null;
  host_details: Record<string, unknown> | null;
  guests_experience: {
    dietary_options?: boolean;
    dietary_types?: string[];
    lock_guest_count?: boolean;
    ask_transportation?: boolean;
    transportation_wording?: string | null;
    transportation_group_url?: string | null;
  } | null;
  invitations: { image_url?: string } | null;
  event_types: { key: string } | null;
};

type GuestRow = {
  id: string;
  name: string;
  amount: number;
  rsvp_status: string;
  meal_counts: unknown;
  needs_transportation: boolean | null;
};

/**
 * Shapes an event row for the RSVP page.
 *
 * The stored title already reads "החתונה של דניאל ונועה"; the page prints the
 * frame as an eyebrow above the names, so it wants the halves apart. Splitting
 * them back out of `host_details` rather than parsing the string keeps the two
 * from drifting - the same thing the reminder page does.
 */
function toEventView(event: EventRow): ConfirmationPageData['event'] {
  const eventType = EventTypeKeySchema.safeParse(
    readEventTypeKey(event.event_types),
  );
  const parts = eventType.success
    ? buildEventTitleParts(eventType.data, readHostNames(event.host_details ?? undefined))
    : null;

  return {
    id: event.id,
    title: event.title,
    // An event whose type never resolved has no frame to set apart, so the
    // stored title carries the whole sentence on its own.
    titlePrefix: parts?.hosts.length ? parts.prefix : null,
    hosts: parts?.hosts.length ? parts.hosts : [event.title],
    eventDate: event.event_date,
    ceremonyTime: event.ceremony_time ?? undefined,
    receptionTime: event.reception_time ?? undefined,
    location: event.location ?? undefined,
    guestExperience: event.guests_experience
      ? {
          dietaryOptions: event.guests_experience.dietary_options,
          dietaryTypes: event.guests_experience.dietary_types,
          lockGuestCount: event.guests_experience.lock_guest_count,
          askTransportation: event.guests_experience.ask_transportation,
          transportationWording: event.guests_experience.transportation_wording ?? null,
          transportationGroupUrl: event.guests_experience.transportation_group_url ?? null,
        }
      : undefined,
    eventType: eventType.success ? eventType.data : undefined,
    invitationImageUrl: event.invitations?.image_url?.trim() || null,
    rsvpOpen: isRsvpOpen(event.event_date),
  };
}

function toGuestView(guest: GuestRow): ConfirmationPageData['guest'] {
  return {
    id: guest.id,
    name: guest.name,
    amount: guest.amount,
    rsvpStatus: guest.rsvp_status as 'pending' | 'confirmed' | 'declined',
    mealCounts: parseMealCounts(guest.meal_counts),
    needsTransportation: guest.needs_transportation ?? null,
  };
}

/**
 * Whether the Event belongs to a Visitor who has not saved it (ADR 0028), as
 * seen by whoever is opening the link. The RSVP and preview links of an
 * unsaved Event reach nobody: the workspace offers them for sharing only after
 * saving, and a copied link shows the same nothing an unknown token does. The
 * Visitor themselves is the exception - previewing their own page is planning.
 */
async function hiddenAsVisitorEvent(
  supabase: ReturnType<typeof createServiceClient>,
  eventId: string,
): Promise<boolean> {
  const { data: event } = await supabase
    .from('events')
    .select('user_id')
    .eq('id', eventId)
    .maybeSingle();
  if (!event) return false;
  const { data: owner } = await supabase
    .from('profiles')
    .select('is_visitor')
    .eq('id', event.user_id)
    .maybeSingle();
  if (owner?.is_visitor !== true) return false;

  return (await getVisitorId()) !== event.user_id;
}

/**
 * Fetches confirmation page data by token using the service role client.
 */
export async function getConfirmationDataByToken(
  token: string,
): Promise<ConfirmationPageData | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('message_deliveries')
    .select(
      `
      id,
      schedule_id,
      guests!inner (
        id, name, amount, rsvp_status, meal_counts, needs_transportation
      ),
      schedules!inner (
        id, attachment, own_image_url,
        schedule_types (key),
        events!inner (${EVENT_COLUMNS}, invitation_video_url, message_plan)
      )
    `,
    )
    .eq('confirmation_token', token)
    .single();

  if (error || !data) {
    return null;
  }

  // Extract nested data — Supabase returns !inner joins as objects
  const guest = data.guests as unknown as GuestRow;
  const schedule = data.schedules as unknown as {
    id: string;
    attachment: string | null;
    own_image_url: string | null;
    schedule_types: { key: string } | { key: string }[] | null;
    events: EventRow & { invitation_video_url: string | null; message_plan: string | null };
  };
  const scheduleType = embeddedOne(schedule.schedule_types);

  // Fetch latest RSVP interaction from guest_interactions
  const { data: interaction } = await supabase
    .from('guest_interactions')
    .select('interaction_type, created_at, metadata')
    .eq('guest_id', guest.id)
    .eq('schedule_id', data.schedule_id)
    .in('interaction_type', ['rsvp_confirm', 'rsvp_decline'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const interactionMetadata = interaction?.metadata as {
    guestCount?: number;
  } | null;

  return {
    deliveryId: data.id,
    respondedAt: interaction?.created_at ?? null,
    responseData: interactionMetadata
      ? {
          guestCount: interactionMetadata.guestCount,
        }
      : null,
    guest: toGuestView(guest),
    event: toEventView(schedule.events),
    scheduleId: schedule.id,
    attachment: rsvpAttachment({
      messagePlan: schedule.events.message_plan,
      scheduleTypeKey: scheduleType?.key,
      attachment: schedule.attachment,
      imageUrl: schedule.events.invitations?.image_url,
      videoUrl: schedule.events.invitation_video_url,
      ownImageUrl: schedule.own_image_url,
    }),
  };
}

/**
 * Fetches confirmation page data by the guest's own invitation_token.
 * Used when a guest accesses the RSVP page before any schedule is executed.
 */
export async function getConfirmationDataByGuestToken(
  token: string,
): Promise<ConfirmationPageData | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('guests')
    .select(
      `
      id, name, amount, rsvp_status, meal_counts, needs_transportation,
      events!inner (${EVENT_COLUMNS})
    `,
    )
    .eq('invitation_token', token)
    .single();

  if (error || !data) {
    return null;
  }
  const event = data.events as unknown as EventRow;
  if (await hiddenAsVisitorEvent(supabase, event.id)) return null;

  return {
    deliveryId: null,
    respondedAt: null,
    responseData: null,
    guest: toGuestView(data as unknown as GuestRow),
    event: toEventView(event),
    scheduleId: null,
    attachment: null,
  };
}

/**
 * Fetches the RSVP page for an event's preview token - the Live Invite Preview
 * Link and the link inside an Owner's Test Message. The guest is a sample, never
 * a real Guest Record, so there is nothing for the page to write to.
 */
export async function getConfirmationPreviewData(
  token: string,
): Promise<ConfirmationPageData | null> {
  if (!UUID_REGEX.test(token)) return null;

  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('events')
    .select(EVENT_COLUMNS)
    .eq('preview_token', token)
    .neq('status', 'draft')
    .maybeSingle();

  if (error || !data) {
    return null;
  }
  if (await hiddenAsVisitorEvent(supabase, (data as unknown as EventRow).id)) return null;

  return {
    deliveryId: null,
    respondedAt: null,
    responseData: null,
    guest: {
      id: 'preview',
      name: 'אורח לדוגמה',
      amount: 2,
      rsvpStatus: 'pending',
      mealCounts: {},
      needsTransportation: null,
    },
    event: toEventView(data as unknown as EventRow),
    scheduleId: null,
    attachment: null,
  };
}
