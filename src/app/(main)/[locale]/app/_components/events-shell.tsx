import type { ReactNode } from 'react';
import { SidebarInset } from '@/components/ui/sidebar';
import { AppShell } from '@/components/layout/app-shell';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { BottomNavProvider } from '@/components/layout/bottom-nav-context';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { ImpersonationBanner } from '@/features/admin/components/impersonation-banner';
import { SaveEventProvider } from '@/features/auth';
import type { EventApp } from '@/features/events';
import type { AppShellUser } from '@/components/layout/user-menu';

/**
 * The app shell with no Event behind it, for the Events Page and the
 * onboarding sheet over it (ADR 0060). The same sidebar and bottom tabs as
 * inside an Event, with the Event's navigation shown inert - they light up the
 * moment there is an Event to belong to.
 */
export function EventsShell({
  events,
  user,
  isVisitor,
  children,
}: {
  events: EventApp[];
  user: AppShellUser;
  isVisitor: boolean;
  children: ReactNode;
}) {
  return (
    <AppShell>
      <SaveEventProvider isVisitor={isVisitor}>
        <div className="flex min-h-0 w-full flex-1">
          <AppSidebar events={events} currentUserId={user.id} user={user} />
          <SidebarInset className="min-w-0 bg-transparent">
            <ImpersonationBanner />
            <BottomNavProvider>
              <div className="flex-1">
                <div className="2xl:container mx-auto h-full">{children}</div>
              </div>
              <MobileBottomNav />
            </BottomNavProvider>
          </SidebarInset>
        </div>
      </SaveEventProvider>
    </AppShell>
  );
}
