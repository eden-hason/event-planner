'use client';

import { useState } from 'react';
import { usePathname } from '@/i18n/navigation';
import { getEventIdFromPathname, resolveNavEventId } from './nav-urls';

/**
 * The Event the nav leads into, and whether the page is inside one - see
 * `resolveNavEventId`. The shell outlives navigation between Events and the
 * Events Page, so the last Event open is remembered for as long as it is up.
 */
export function useNavEventId(events: readonly { id: string }[]) {
  const pathname = usePathname();
  const routeEventId = getEventIdFromPathname(pathname);
  const [lastEventId, setLastEventId] = useState(routeEventId);
  // Updated during render rather than in an effect, so the frame that leaves
  // an Event already knows which one it was.
  if (routeEventId && routeEventId !== lastEventId) setLastEventId(routeEventId);

  return {
    routeEventId,
    eventId: resolveNavEventId(routeEventId, lastEventId, events),
  };
}
