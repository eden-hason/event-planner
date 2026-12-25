'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Banknote,
  Clapperboard,
  Wrench,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'סקירה', href: '/admin', icon: LayoutDashboard },
  { label: 'משתמשים', href: '/admin/users', icon: Users },
  { label: 'אירועים', href: '/admin/events', icon: CalendarDays },
  { label: 'תשלומים', href: '/admin/payments', icon: Banknote },
  { label: 'סרטוני Moments', href: '/admin/moments', icon: Clapperboard },
  { label: 'תפעול', href: '/admin/operations', icon: Wrench },
  { label: 'הגדרות', href: '/admin/configuration', icon: SlidersHorizontal },
] as const;

export function BackOfficeNav({
  email,
  environment,
}: {
  email: string;
  environment: string;
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    // On the right, like the event app's sidebar under the RTL <html>.
    <Sidebar side="right" className="border-sidebar-border">
      <SidebarHeader className="px-3 pt-3.5">
        <div className="flex items-baseline gap-2 px-2">
          <span className="text-primary-strong text-[15px] font-bold tracking-tight">Kululu</span>
          <span className="text-muted-foreground text-[10px] font-semibold tracking-[0.09em] uppercase">
            ניהול
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 pt-2">
        <SidebarMenu className="gap-0.5">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const isActive =
              href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);

            return (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  // `text-start`, not the primitive's `text-left`: under RTL a
                  // left-aligned label sits away from its icon at the far edge.
                  className={cn(
                    'h-9 text-start text-[13.5px]',
                    isActive
                      ? '!bg-app-nav-active !text-app-nav-active-foreground font-bold'
                      : 'text-app-nav font-medium',
                  )}
                >
                  <Link href={href} onClick={() => setOpenMobile(false)}>
                    <Icon />
                    <span className="flex-1">{label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="gap-3 px-5 pb-4">
        <div className="self-start">
          <ThemeToggle labels={{ light: 'בהיר', dark: 'כהה', system: 'מערכת' }} />
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-muted-foreground truncate text-xs">{email}</span>
          <span className="text-muted-foreground/70 text-[11px]">{environment}</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
