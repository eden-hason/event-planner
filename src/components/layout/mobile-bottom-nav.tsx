'use client';

import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import {
  IconHome,
  IconDots,
  IconListDetails,
  IconSend,
  IconUsers,
} from '@tabler/icons-react';
import {
  MobileTabBar,
  type MobileTabBarItem,
} from '@/components/layout/mobile-tab-bar';
import { isGuestImportRoute } from './app-shell';
import { useBottomNavHidden } from './bottom-nav-context';
import { useMoreNavItems } from './more-nav-items';
import { buildNavUrl } from './nav-urls';
import { useNavEventId } from './use-nav-event-id';

export function MobileBottomNav({ events }: { events: readonly { id: string }[] }) {
  const pathname = usePathname();
  const bottomNavHidden = useBottomNavHidden();
  const { eventId } = useNavEventId(events);
  const tNav = useTranslations('navigation');
  // Only to decide whether the tab has anywhere to lead - the "More" page owns
  // the rendering of the tools themselves.
  const moreItems = useMoreNavItems();

  // The guest-import wizard is a full-screen takeover with its own sticky
  // footer sitting exactly where this nav would - see `isGuestImportRoute`.
  if (isGuestImportRoute(pathname)) {
    return null;
  }

  // A page that wants the whole bottom edge for itself has said so.
  if (bottomNavHidden) {
    return null;
  }

  // Without any Event there is nowhere for the tabs to lead, so they stay inert
  // rather than linking back to a route that cannot resolve. Above an Event
  // they lead into the last one open - see `resolveNavEventId`.
  const disabled = !eventId;

  const primaryItems: MobileTabBarItem[] = [
    {
      value: 'home',
      label: tNav('home'),
      icon: IconHome,
      href: buildNavUrl('/app/home', eventId),
      disabled,
    },
    {
      value: 'eventDetails',
      label: tNav('eventDetails'),
      icon: IconListDetails,
      href: buildNavUrl('/app/details', eventId),
      disabled,
    },
    {
      value: 'guests',
      label: tNav('guests'),
      icon: IconUsers,
      href: buildNavUrl('/app/guests', eventId),
      disabled,
    },
    {
      value: 'schedules',
      label: tNav('schedules'),
      icon: IconSend,
      href: buildNavUrl('/app/schedules', eventId),
      disabled,
    },
  ];

  // Digital Gifting, Share, Seating and the AI assistant live on the "More"
  // page rather than in a popover: it is a full screen, so each tool gets a
  // description and the current event gets a header with its own switcher.
  const moreTab: MobileTabBarItem = {
    value: 'more',
    label: tNav('more'),
    icon: IconDots,
    href: buildNavUrl('/app/more', eventId),
    disabled,
  };

  const items = [...primaryItems, ...(moreItems.length > 0 ? [moreTab] : [])];

  return <MobileTabBar items={items} />;
}
