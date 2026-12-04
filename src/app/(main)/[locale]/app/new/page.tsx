import { redirect } from '@/i18n/navigation';
import { setRequestLocale } from 'next-intl/server';
import { savePageHref } from '@/features/auth';
import { profileStepHref } from '@/features/auth/utils/profile-step';
import { EventsPage } from '@/features/events/components';
import { OnboardingSheet } from '@/features/events/components/onboarding/onboarding-sheet';
import { EventsShell } from '../_components/events-shell';
import { loadEventsPage } from '../_components/load-events-page';

export const dynamic = 'force-dynamic';

/**
 * The onboarding sheet, over the Events Page it closes back to (ADR 0060).
 * A URL of its own, so a refresh or a resume lands back in it; an open Draft
 * Event resumes at its first unanswered question.
 */
export default async function NewEventPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const data = await loadEventsPage();
  if (!data) return redirect({ href: '/login?next=/app/new', locale });

  const isVisitor = !!data.user.isVisitor;

  // A Visitor has one Event (ADR 0028): a second waits until this one is saved.
  if (isVisitor && data.events.length > 0) {
    redirect({ href: savePageHref('/app?all=1', { reason: 'anotherEvent' }), locale });
  }

  if (!isVisitor && data.profile && !data.profile.initialSetupComplete) {
    redirect({ href: profileStepHref('/app/new'), locale });
  }

  return (
    <EventsShell events={data.events} user={data.shellUser} isVisitor={isVisitor}>
      <div aria-hidden inert>
        <EventsPage
          cards={data.cards}
          draft={data.draftCard}
          isVisitor={isVisitor}
          firstName={data.firstName}
        />
      </div>
      <OnboardingSheet draft={data.draft} />
    </EventsShell>
  );
}
