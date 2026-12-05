import type { ReactNode } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { getEffectiveUser } from '@/features/auth/queries';
import { getAllUserEvents } from '@/features/events/queries';
import { SidebarInset } from '@/components/ui/sidebar';
import { AppShell } from '@/components/layout/app-shell';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { BottomNavProvider } from '@/components/layout/bottom-nav-context';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { LayoutContentWrapper } from '@/components/layout/layout-content-wrapper';
import { ImpersonationBanner } from '@/features/admin/components/impersonation-banner';
import { SaveEventProvider } from '@/features/auth';

/**
 * The app shell: sidebar, bottom tabs and the content column beside them.
 *
 * It sits above both the Events Page and every Event, so moving between them
 * swaps only the content column - the sidebar stays put, and `loading.tsx`
 * spins inside the column rather than over a blank screen. The guards stay
 * with the pages: they know where to send a signed-out visitor back to, and
 * this layout renders nothing of its own without a user.
 */
export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [user, events] = await Promise.all([getEffectiveUser(), getAllUserEvents()]);
  if (!user) return <>{children}</>;

  return (
    <AppShell>
      {/* A Visitor plans freely; anything that needs an account opens the
          save page this leads to (ADR 0028). Above the sidebar too, whose
          user menu is one of the ways in. */}
      <SaveEventProvider isVisitor={!!user.isVisitor}>
        <div className="flex min-h-0 w-full flex-1">
          <AppSidebar
            events={events}
            currentUserId={user.id}
            user={{
              id: user.id,
              name: user.displayName || '',
              email: user.email,
              phone: user.phone,
              avatar: user.avatar,
            }}
          />
          {/* `min-w-0`: a flex item never shrinks below its content by default,
              so a page wider than the room left would slide under the sidebar. */}
          <SidebarInset className="min-w-0 bg-transparent">
            <ImpersonationBanner />
            <BottomNavProvider>
              <LayoutContentWrapper>{children}</LayoutContentWrapper>
              <MobileBottomNav events={events} />
            </BottomNavProvider>
          </SidebarInset>
        </div>
      </SaveEventProvider>
    </AppShell>
  );
}
