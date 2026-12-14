import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CalendarPlus } from 'lucide-react';

import { GoogleIcon } from '@/components/icons';

import { getGuestEventPageEvent, getSaveTheDatePageMedia } from '../queries/guest-event-page';
import {
  ACTION_CLASS,
  EventDetails,
  EventTitle,
  GuestEventPageShell,
} from './guest-event-page';
import { InvitationImageViewer } from '@/components/invitation-image-viewer';

/**
 * The page the save-the-date SMS links to - the SMS counterpart of the
 * WhatsApp message's image header and "הוספה ליומן" button, which a text
 * message cannot carry.
 *
 * Same design as the reminder page (/r), with the invitation image on top when
 * one is uploaded. Nothing to act on but the calendar: no RSVP (a later
 * Confirmation asks for that), no navigation or gifting yet.
 *
 * On the current Message Plan the Save the Date carries its own image or video
 * (ADR 0064): the page shows that one, or none, rather than the invitation
 * image, and leaves the venue out as the message does.
 *
 * The calendar is two buttons, Google and an .ics for Apple and Outlook, the
 * phone's own first. One button that guessed by phone failed inside WhatsApp's
 * in-app browser (an .ics it cannot open, a signed-out Google), so the Guest
 * picks, and an iPhone is told to try Safari if the .ics does not open. The
 * WhatsApp button reaches this page through the link its tap is answered with,
 * so it opens in the phone's own browser (ADR 0064, amended 2026-12-14).
 */
export async function SaveTheDatePage({ code }: { code: string }) {
  const [event, current] = await Promise.all([
    getGuestEventPageEvent(code),
    getSaveTheDatePageMedia(code),
  ]);

  if (!event) notFound();

  const image = current
    ? current.media?.type === 'image'
      ? current.media.url
      : null
    : event.invitationImageUrl;
  const video = current?.media?.type === 'video' ? current.media.url : null;

  const userAgent = (await headers()).get('user-agent') ?? '';
  const android = /android/i.test(userAgent);
  const apple = /iphone|ipad|ipod|macintosh/i.test(userAgent);
  const calendarButtons = [
    {
      key: 'google',
      href: `/cal/${code}?as=google`,
      label: 'יומן Google',
      icon: <GoogleIcon />,
    },
    {
      key: 'ics',
      href: `/cal/${code}?as=ics`,
      label: 'יומן Apple או Outlook',
      icon: <CalendarPlus className="text-primary-strong size-[20px] shrink-0" />,
    },
  ];
  if (!android) calendarButtons.reverse();

  return (
    <GuestEventPageShell footerDelay="0.46s">
      <EventTitle
        titlePrefix={event.titlePrefix}
        hosts={event.hosts}
        topMargin="86px"
      />

      {image ? (
        <div
          className="reminder-rise mt-9 flex w-full justify-center"
          style={{ animationDelay: '0.24s' }}
        >
          <InvitationImageViewer src={image} />
        </div>
      ) : null}

      {video ? (
        <div
          className="reminder-rise mt-9 flex w-full justify-center"
          style={{ animationDelay: '0.24s' }}
        >
          <video
            src={video}
            controls
            playsInline
            preload="metadata"
            className="max-h-[70vh] w-full rounded-2xl bg-black shadow-sm"
          />
        </div>
      ) : null}

      <EventDetails
        eventDate={event.eventDate}
        receptionTime={event.receptionTime}
        venueName={current ? undefined : event.location?.name}
      />

      {event.eventDate ? (
        <section
          aria-label="הוספה ליומן"
          className="reminder-rise mt-8 flex w-full flex-col gap-2.5"
          style={{ animationDelay: '0.38s' }}
        >
          <p className="text-center text-lg font-semibold tracking-[-0.01em]">הוספה ליומן</p>
          {calendarButtons.map((button) => (
            <a
              key={button.key}
              href={button.href}
              className={`${ACTION_CLASS} min-h-[56px] text-base font-semibold`}
            >
              {button.icon}
              <span>{button.label}</span>
            </a>
          ))}
          {apple ? (
            <p className="text-muted-foreground text-center text-xs">
              לא נפתח? פתחו את הדף ב-Safari ונסו שוב
            </p>
          ) : null}
        </section>
      ) : null}
    </GuestEventPageShell>
  );
}
