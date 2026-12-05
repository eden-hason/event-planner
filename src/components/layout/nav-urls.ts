import type { ComponentProps } from 'react';
import type { Link } from '@/i18n/navigation';

/**
 * The href type `@/i18n/navigation`'s `Link` accepts. Nav URLs are built from
 * strings, so every builder here hands back a value already narrowed to it.
 */
export type NavHref = ComponentProps<typeof Link>['href'];

/**
 * `/app/{eventId}/…` - null on the routes above an event, like `/app`, and on
 * `/app/new`, the onboarding sheet. The one place the app reads it from a path.
 */
export function getEventIdFromPathname(pathname: string): string | null {
  const match = pathname.match(/^\/app\/(?!new(?:\/|$))([^/]+)/);
  return match ? match[1] : null;
}

/**
 * Rewrites an event-less template path (`/app/guests`) onto the current event.
 *
 * Without an event id the template is returned as-is; callers disable the nav
 * entry in that case rather than linking to a route that cannot resolve.
 */
export function buildNavUrl(basePath: string, eventId: string | null): NavHref {
  const url = eventId ? basePath.replace(/^\/app\//, `/app/${eventId}/`) : basePath;
  return url as NavHref;
}

/**
 * The Event the sidebar and bottom tabs lead into.
 *
 * Inside an Event it is that Event. Above one - the Events Page, the
 * onboarding sheet - the nav stays live as long as there is any Event to lead
 * to: the one last open in this tab if it still exists, else the newest.
 * Null only with no Event at all, which is when the nav goes inert.
 */
export function resolveNavEventId(
  routeEventId: string | null,
  lastEventId: string | null,
  events: readonly { id: string }[],
): string | null {
  if (routeEventId) return routeEventId;
  if (lastEventId && events.some((event) => event.id === lastEventId)) return lastEventId;
  return events[0]?.id ?? null;
}
