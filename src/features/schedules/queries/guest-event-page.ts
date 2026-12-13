import { createServiceClient } from '@/lib/supabase/service';
import {
  buildEventTitleParts,
  readEventTypeKey,
  readHostNames,
  EventTypeKeySchema,
} from '@/features/events';

/**
 * Loads the little the public per-event pages need - the reminder page (/r),
 * the save-the-date page (/s) and the invitation video page (/v) - keyed by the
 * event's public short code.
 *
 * Unauthenticated and service-role, exactly like /nav/[code]: a guest holding
 * the link has no session, and RLS scopes events to their owner. The defence
 * here is the column list - never `select('*')` - so a public page cannot leak
 * user_id, budget, guest counts, or anything else on the row.
 */
export type GuestEventPageEvent = {
  /** The "החתונה של" frame, printed above the names. Absent on an event whose
   *  type never resolved, where `title` carries the whole sentence instead. */
  titlePrefix: string | null;
  /** The host names on their own, so the page can set them apart. Falls back
   *  to the stored title when there is no type to frame them with. */
  hosts: string[];
  title: string;
  eventDate: string | null;
  receptionTime: string | null;
  location: { name?: string; coords?: { lat: number; lng: number } } | null;
  paybox: { link: string } | null;
  bit: { link: string } | null;
  /** The uploaded invitation, shown at the top of the save-the-date page. */
  invitationImageUrl: string | null;
  /** A Bespoke Template's video, played by the invitation video page. */
  invitationVideoUrl: string | null;
};

export async function getGuestEventPageEvent(
  code: string,
): Promise<GuestEventPageEvent | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('events')
    .select(
      'title, location, event_settings, event_date, reception_time, host_details, invitations, invitation_video_url, event_types (key)',
    )
    .eq('short_code', code)
    .single();

  if (error || !data) return null;

  const settings = data.event_settings as {
    // `link` is optional on both: a half-configured row, or a legacy Bit row
    // configured before Bit moved from a phone number to a link (holding
    // `phoneNumber` and no `link`). Such a row must read as "not configured",
    // never crash - hence the optional chaining below.
    paybox_config?: { enabled: boolean; link?: string };
    bit_config?: { enabled: boolean; link?: string };
  } | null;

  const paybox = settings?.paybox_config;
  const bit = settings?.bit_config;

  // The stored title already reads "החתונה של דניאל ונועה"; the page wants the
  // frame and the names apart. Splitting it back out of `host_details` rather
  // than parsing the string keeps the two agreeing with each other.
  const eventType = EventTypeKeySchema.safeParse(
    readEventTypeKey(data.event_types),
  );
  const parts = eventType.success
    ? buildEventTitleParts(
        eventType.data,
        readHostNames(data.host_details as Record<string, unknown> | undefined),
      )
    : null;

  return {
    titlePrefix: parts?.hosts.length ? parts.prefix : null,
    hosts: parts?.hosts.length ? parts.hosts : [data.title],
    title: data.title,
    eventDate: data.event_date,
    receptionTime: data.reception_time,
    location: data.location,
    // A provider shows up only when it is both enabled and configured - the
    // toggle and its value are separate fields, and a button pointing at an
    // empty link is worse than no button.
    paybox: paybox?.enabled && paybox.link?.trim() ? { link: paybox.link } : null,
    bit: bit?.enabled && bit.link?.trim() ? { link: bit.link } : null,
    invitationImageUrl:
      (data.invitations as { image_url?: string } | null)?.image_url?.trim() || null,
    invitationVideoUrl: data.invitation_video_url?.trim() || null,
  };
}

/**
 * What the save-the-date page (/s) shows above the details on an Event on the
 * current Message Plan (ADR 0064): its Save the Date's own image or video, as
 * the message attached it, or nothing. Null on a Classic Event, or a current
 * one with no Save the Date, which keep the page as it was.
 *
 * Read through the same public short code and service role as the rest of the
 * page, and the same rule: the columns named, never the row.
 */
export type SaveTheDatePageMedia = {
  media: { type: 'image' | 'video'; url: string } | null;
};

export async function getSaveTheDatePageMedia(
  code: string,
): Promise<SaveTheDatePageMedia | null> {
  const supabase = createServiceClient();
  const { data: event, error } = await supabase
    .from('events')
    .select('id, message_plan')
    .eq('short_code', code)
    .maybeSingle();
  if (error || !event || event.message_plan !== 'current') return null;

  const { data: schedule, error: scheduleError } = await supabase
    .from('schedules')
    .select('attachment, own_image_url, own_video_url, schedule_types!inner (key)')
    .eq('event_id', event.id)
    .eq('schedule_types.key', 'save_the_date')
    .limit(1)
    .maybeSingle();
  if (scheduleError || !schedule) return null;

  const image = schedule.own_image_url?.trim();
  const video = schedule.own_video_url?.trim();
  if (schedule.attachment === 'image' && image) return { media: { type: 'image', url: image } };
  if (schedule.attachment === 'video' && video) return { media: { type: 'video', url: video } };
  return { media: null };
}
