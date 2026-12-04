import { redirect } from '@/i18n/navigation';
import { setRequestLocale } from 'next-intl/server';
import { VisitorDroppedDialog } from '@/features/auth';
import { EventsPage } from '@/features/events/components';
import { getLastUserEvent } from '@/features/events/queries';
import { profileStepHref } from '@/features/auth/utils/profile-step';
import { EventsShell } from './_components/events-shell';
import { loadEventsPage } from './_components/load-events-page';

// Every lookup reads the session cookie, so this route can never be static.
// Declaring it keeps the prerender probe from attempting it and logging a
// dynamic-server-usage error on every build.
export const dynamic = 'force-dynamic';

/**
 * The Events Page (ADR 0060) - but only for someone without a published
 * Event. Anyone with one still lands on their last Event's Home: nearly every
 * Owner has one Event, and an extra tap on every visit buys them nothing.
 * `?all` is the switcher's "All events", which always shows the page.
 */
export default async function AppPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ all?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { all } = await searchParams;

  if (all === undefined) {
    const event = await getLastUserEvent();
    if (event?.id) redirect({ href: `/app/${event.id}/home`, locale });
  }

  const data = await loadEventsPage();
  if (!data) return redirect({ href: '/login', locale });

  // An account from before the profile step moved to sign-in, still without a
  // name: it answers it once, here rather than in onboarding.
  if (!data.user.isVisitor && data.profile && !data.profile.initialSetupComplete) {
    redirect({ href: profileStepHref('/app'), locale });
  }

  return (
    <EventsShell events={data.events} user={data.shellUser} isVisitor={!!data.user.isVisitor}>
      <EventsPage
        cards={data.cards}
        draft={data.draftCard}
        isVisitor={!!data.user.isVisitor}
        firstName={data.firstName}
      />
      {/* An account with no Event to land on lands here after a sign-in that
          dropped a Visitor's draft; it is told so once (ADR 0028). */}
      <VisitorDroppedDialog place="events" />
    </EventsShell>
  );
}
