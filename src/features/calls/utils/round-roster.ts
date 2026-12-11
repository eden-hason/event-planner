import { inAudience } from '@/features/schedules/utils/audience';
import type { CallOutcome } from '../types';

type RosterGuest = { id: string; rsvp_status: string | null };
type RosterLog = { guest_id: string; outcome: CallOutcome | null };

export type RosterEntry<G, L> = { guest: G; log: L | null };

export type RoundRoster<G, L> = {
  /** The round's audience: everyone it has called, and everyone it still has to */
  members: RosterEntry<G, L>[];
  /** Not called, and no longer in the target - they answered by other means first */
  answeredOnOwn: RosterEntry<G, L>[];
};

/**
 * Who a Call Round is calling, right now (ADR 0062).
 *
 * - A Guest the round has called stays in it, whatever they did after.
 * - A Guest it has not called is in it while they match its target. One who stopped
 *   matching - answered on their own - counts as done and leaves the calls to make.
 * - While the round is open, a Guest who matches the target and is inside the Record
 *   Package joins it, with or without a log row yet. Once it is complete nobody joins.
 *
 * `outsidePackage` is null when the Record Package could not be worked out. Nobody
 * joins then: a round never calls outside the package on a guess (ADR 0027).
 */
export function buildRoundRoster<G extends RosterGuest, L extends RosterLog>(input: {
  guests: readonly G[];
  logs: readonly L[];
  targetStatus: string | null;
  open: boolean;
  outsidePackage: ReadonlySet<string> | null;
}): RoundRoster<G, L> {
  const matches = (guest: G) => inAudience(input.targetStatus, guest.rsvp_status ?? 'pending');
  const guestsById = new Map(input.guests.map((guest) => [guest.id, guest]));
  const logged = new Set<string>();

  const members: RosterEntry<G, L>[] = [];
  const answeredOnOwn: RosterEntry<G, L>[] = [];

  for (const log of input.logs) {
    const guest = guestsById.get(log.guest_id);
    // A deleted Guest Record takes its log with it, so this is a read that raced one.
    if (!guest) continue;
    logged.add(guest.id);
    if (log.outcome || matches(guest)) members.push({ guest, log });
    else answeredOnOwn.push({ guest, log });
  }

  if (input.open && input.outsidePackage) {
    for (const guest of input.guests) {
      if (logged.has(guest.id) || input.outsidePackage.has(guest.id) || !matches(guest)) continue;
      members.push({ guest, log: null });
    }
  }

  return { members, answeredOnOwn };
}
