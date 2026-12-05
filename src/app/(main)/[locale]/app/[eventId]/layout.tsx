import React from 'react';
import { redirect } from '@/i18n/navigation';
import { setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getEventById } from '@/features/events/queries';
import { getEffectiveUser } from '@/features/auth/queries';
import { HiddenOnFullTakeoverRoute } from '@/components/layout/app-shell';
import { PageCard } from '@/components/layout/page-card';
import {
  FeatureLayoutProvider,
  CollaborationProvider,
} from '@/components/feature-layout';
import { AiAssistant } from '@/features/ai-chat';
import {
  EventBillingStatusProvider,
  deriveHeaderStatus,
} from '@/features/billing';

/**
 * The guard that decides whether an Event's pages render, and the Event-scoped
 * providers around them. The shell itself - sidebar, bottom tabs - is the
 * `/app` layout's, shared with the Events Page, so switching Events or going to
 * "All events" keeps it on screen.
 */
export default async function EventLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; eventId: string }>;
}) {
  const { locale, eventId } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();

  // Fetched together: the event decides whether this layout renders, and the
  // rest is what it renders with.
  const [{ data: auth }, event, effectiveUser] = await Promise.all([
    supabase.auth.getUser(),
    getEventById(eventId),
    getEffectiveUser(),
  ]);

  if (!auth.user) {
    return redirect({ href: '/login', locale });
  }

  // A Draft Event is not a workspace: it may have no date, and every page below
  // this layout assumes the answers exist. Reaching one by URL lands on the
  // Events Page, where it waits as an unfinished card (ADR 0060).
  if (!event || event.status === 'draft') {
    return redirect({ href: '/app?all=1', locale });
  }

  const userId = effectiveUser?.id ?? auth.user.id;
  const isCreator = event.userId === userId;

  return (
    <CollaborationProvider isCreator={isCreator}>
      <FeatureLayoutProvider>
        <EventBillingStatusProvider
          value={deriveHeaderStatus(event.billingStatus)}
          eventName={event.title}
        >
          <PageCard>{children}</PageCard>
        </EventBillingStatusProvider>
        <HiddenOnFullTakeoverRoute>
          <AiAssistant eventId={eventId} />
        </HiddenOnFullTakeoverRoute>
      </FeatureLayoutProvider>
    </CollaborationProvider>
  );
}
