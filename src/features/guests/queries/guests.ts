import { getEffectiveClient } from '@/lib/supabase/admin';
import { phoneComparisonKey } from '@/lib/phone';
import { loadNumberProblems } from '../services/number-problems';
import type { NumberProblem } from '../types';
import {
  DbToAppTransformerSchema,
  GuestApp,
  GuestWithGroupApp,
  GroupInfoSchema,
} from '@/features/guests/schemas';

export const getEventGuests = async (eventId: string): Promise<GuestApp[]> => {
  try {
    const { supabase } = await getEffectiveClient();
    const { data: guests, error } = await supabase
      .from('guests')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true });
    if (error) {
      console.error('Error fetching guests for event:', error);
      return [];
    }

    if (!guests || guests.length === 0) {
      return [];
    }

    // Transform each guest from DB model to app model using Zod transformer
    const transformedGuests: GuestApp[] = [];
    for (const guest of guests) {
      try {
        const transformedGuest = DbToAppTransformerSchema.parse(guest);
        transformedGuests.push(transformedGuest);
      } catch (err) {
        console.error(
          'Failed to parse guest data with Zod transformer:',
          err,
          guest,
        );
      }
    }

    return transformedGuests;
  } catch (error) {
    console.error('Error fetching guests for event:', error);
    return [];
  }
};

/**
 * Fetches all existing phone numbers for guests in an event.
 * Used for duplicate detection during CSV import.
 */
export const getEventGuestPhones = async (
  eventId: string,
): Promise<Map<string, string>> => {
  try {
    const { supabase } = await getEffectiveClient();
    const { data, error } = await supabase
      .from('guests')
      .select('phone_number, name')
      .eq('event_id', eventId)
      .not('phone_number', 'is', null);

    if (error) {
      console.error('Error fetching guest phones:', error);
      return new Map();
    }

    // Map normalized phone → guest name for duplicate detection + conflict display.
    // Keyed on the same canonical form the import side uses, so a stored
    // `+972545451963` still matches a pasted `054-545-1963`.
    const phones = new Map<string, string>();
    for (const row of data || []) {
      if (row.phone_number) {
        phones.set(phoneComparisonKey(row.phone_number), row.name);
      }
    }

    return phones;
  } catch (error) {
    console.error('Error fetching guest phones:', error);
    return new Map();
  }
};

export const getEventGuestsWithGroups = async (
  eventId: string,
): Promise<GuestWithGroupApp[]> => {
  try {
    const { supabase } = await getEffectiveClient();

    // Fetch guests with their group using Supabase's relation syntax
    const { data: guests, error } = await supabase
      .from('guests')
      .select(
        `
        *,
        groups (
          id,
          name,
          icon,
          side
        )
      `,
      )
      .eq('event_id', eventId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true });

    if (error) {
      console.error('Error fetching guests with groups:', error);
      return [];
    }

    if (!guests || guests.length === 0) {
      return [];
    }

    // Transform each guest and its group
    const transformedGuests: GuestWithGroupApp[] = [];
    for (const guest of guests) {
      try {
        const baseGuest = DbToAppTransformerSchema.parse(guest);

        // Transform the nested group object
        let group = null;
        if (guest.groups) {
          try {
            group = GroupInfoSchema.parse(guest.groups);
          } catch {
            console.error(
              'Failed to parse group info for guest:',
              guest.groups,
            );
          }
        }

        transformedGuests.push({
          ...baseGuest,
          group,
        });
      } catch (err) {
        console.error('Failed to parse guest with group:', err, guest);
      }
    }

    return transformedGuests;
  } catch (error) {
    console.error('Error fetching guests with groups:', error);
    return [];
  }
};

/**
 * Guest headcount per event, keyed by event id.
 *
 * One `head: true` count per event rather than a single `.in()` select:
 * PostgREST caps a select at 1000 rows, which would quietly undercount a large
 * guest list, and a user only ever holds a handful of events. Events with no
 * guests still get a `0` entry, so callers can tell "none" from "not fetched".
 */
export const getGuestCountsByEvent = async (
  eventIds: string[],
): Promise<Record<string, number>> => {
  if (eventIds.length === 0) return {};

  try {
    const { supabase } = await getEffectiveClient();

    const entries = await Promise.all(
      eventIds.map(async (eventId) => {
        const { count, error } = await supabase
          .from('guests')
          .select('id', { count: 'exact', head: true })
          .eq('event_id', eventId);

        if (error) {
          console.error('Error counting guests for event:', error);
          return [eventId, 0] as const;
        }

        return [eventId, count ?? 0] as const;
      }),
    );

    return Object.fromEntries(entries);
  } catch (error) {
    console.error('Error counting guests for events:', error);
    return {};
  }
};

/**
 * The Event's Number Problems (ADR 0061), by Guest Record, for the guest list's
 * badges, its `?issue=numbers` scope and the drawer. A plain object so it crosses
 * to the client; empty when the lookup fails, which hides the badges rather than
 * the list.
 */
export async function getEventNumberProblems(
  eventId: string,
): Promise<Record<string, NumberProblem>> {
  const { supabase } = await getEffectiveClient();
  const problems = await loadNumberProblems(supabase, eventId);
  return problems ? Object.fromEntries(problems) : {};
}
