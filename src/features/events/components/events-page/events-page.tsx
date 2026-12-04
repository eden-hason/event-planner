'use client';

import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronLeft, LayoutGrid, Lock, MessageCircleHeart, Plus, Wallet } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { useSaveEvent } from '@/features/auth';
import {
  splitEventsPageCards,
  type EventsPageCard,
  type EventsPageDraft,
} from '../../utils/events-page';

/**
 * The account-level Events Page (ADR 0060): every published Event the person
 * can open, any Draft Event as an unfinished card, or - with nothing yet - a
 * welcome that creates the first one.
 *
 * It renders inside the app shell with no Event behind it, so its own title
 * row carries its one action: "New event", "Sign in" for a Visitor with
 * nothing yet, or "Save your event" for a Visitor who has one.
 */
export function EventsPage({
  cards,
  draft,
  isVisitor,
  firstName,
}: {
  cards: EventsPageCard[];
  draft: EventsPageDraft | null;
  isVisitor: boolean;
  /** For the welcome's greeting; empty for a Visitor, who has no name yet. */
  firstName?: string;
}) {
  const t = useTranslations('eventsPage');
  const { openSave } = useSaveEvent();
  const empty = cards.length === 0 && !draft;
  // A Visitor has one Event (ADR 0028): a second waits until this one is saved.
  const visitorHoldsEvent = isVisitor && cards.length > 0;
  const { upcoming, past } = splitEventsPageCards(cards);

  let action: ReactNode = null;
  if (visitorHoldsEvent) {
    action = (
      <>
        <button
          type="button"
          onClick={() => openSave()}
          className="bg-primary text-primary-foreground h-10 cursor-pointer rounded-full px-4 text-sm font-bold shadow-[0_6px_16px_color-mix(in_oklab,var(--primary)_30%,transparent)]"
        >
          {t('saveEvent')}
        </button>
        <button
          type="button"
          aria-label={t('newEvent')}
          onClick={() => openSave('anotherEvent')}
          className="border-primary text-primary flex size-10 cursor-pointer items-center justify-center rounded-full border-[1.5px]"
        >
          <Plus className="size-[18px]" strokeWidth={2.2} />
        </button>
      </>
    );
  } else if (isVisitor && !draft) {
    action = (
      <Link
        href="/login"
        className="text-primary flex h-10 items-center px-1.5 text-[15px] font-bold"
      >
        {t('signIn')}
      </Link>
    );
  } else if (!empty) {
    action = (
      <Link
        href="/app/new"
        className="border-primary text-primary flex h-10 items-center gap-2 rounded-full border-[1.5px] px-4 text-[15px] font-bold"
      >
        <Plus className="size-[18px]" strokeWidth={2.2} />
        <span>{t('newEvent')}</span>
      </Link>
    );
  }

  return (
    <div className="mb-[calc(var(--app-bottom-nav-height)+env(safe-area-inset-bottom))] flex min-h-[calc(100svh-var(--app-bottom-nav-height))] flex-col md:mb-0 md:min-h-svh">
      <header className="flex min-h-[62px] items-center justify-between gap-4 px-4 pt-5 pb-0.5 md:min-h-11 md:px-6 md:pt-6">
        <h1 className="truncate text-2xl leading-tight font-extrabold">{t('title')}</h1>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </header>

      <main className="flex flex-1 flex-col px-4 pt-4 pb-6 md:px-6">
        {empty ? (
          <EmptyWelcome firstName={isVisitor ? undefined : firstName} />
        ) : (
          <div className="flex flex-col gap-[18px] md:gap-7">
            {visitorHoldsEvent && (
              <p className="text-muted-foreground flex items-center gap-1.5 text-[13px]">
                <Lock className="size-3.5" aria-hidden />
                <span>{t('visitorLocked')}</span>
              </p>
            )}
            <CardGrid>
              {draft && <DraftCard draft={draft} />}
              {upcoming.map((card) => (
                <EventCard key={card.id} card={card} />
              ))}
            </CardGrid>
            {past.length > 0 && (
              <>
                <h2 className="text-muted-foreground pt-3 text-sm font-bold">{t('past')}</h2>
                <CardGrid>
                  {past.map((card) => (
                    <EventCard key={card.id} card={card} />
                  ))}
                </CardGrid>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function CardGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 md:gap-6 xl:grid-cols-3">
      {children}
    </div>
  );
}

/** The type's scene, cropped square - the same art Home's Hero opens with. */
function EventArt({
  eventType,
  className,
  faded = false,
}: {
  eventType?: string;
  className?: string;
  faded?: boolean;
}) {
  return (
    <div className={cn('bg-muted shrink-0 overflow-hidden', className)}>
      {eventType && (
        // eslint-disable-next-line @next/next/no-img-element -- a fixed public asset, already sized
        <img
          src={`/hero-${eventType.replace('_', '-')}-scene.webp`}
          alt=""
          className={cn('block size-full object-cover', faded && 'opacity-55')}
        />
      )}
    </div>
  );
}

function EventCard({ card }: { card: EventsPageCard }) {
  const t = useTranslations('eventsPage');
  const locale = useLocale();
  const ended = card.daysLeft !== null && card.daysLeft < 0;

  return (
    <Link
      href={`/app/${card.id}/home`}
      className={cn(
        'bg-card text-card-foreground flex items-center gap-3.5 rounded-[20px] border p-3 shadow-[0_1px_2px_rgba(26,11,46,0.04),0_8px_24px_rgba(26,11,46,0.06)] transition-colors hover:border-[color-mix(in_oklab,var(--primary)_40%,var(--border))]',
        ended && 'opacity-70',
      )}
    >
      <EventArt eventType={card.eventType} className="size-[60px] rounded-[14px]" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="truncate text-[17px] font-bold">{card.title}</h3>
        <div className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm">
          {card.date ? (
            <>
              <span>
                {new Intl.DateTimeFormat(locale, {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                }).format(new Date(`${card.date}T00:00:00Z`))}
              </span>
              <span aria-hidden>·</span>
              {ended ? (
                <span>{t('ended')}</span>
              ) : (
                <span className="text-primary font-semibold">
                  {t('countdown', { days: card.daysLeft ?? 0 })}
                </span>
              )}
            </>
          ) : (
            <span>{t('noDate')}</span>
          )}
          {card.shared && (
            <>
              <span aria-hidden>·</span>
              <span>{t('shared')}</span>
            </>
          )}
        </div>
      </div>
      <ChevronLeft className="text-muted-foreground size-5 shrink-0 ltr:rotate-180" aria-hidden />
    </Link>
  );
}

function DraftCard({ draft }: { draft: EventsPageDraft }) {
  const t = useTranslations('eventsPage.draft');
  const tTypes = useTranslations('eventDetails.types');
  const locale = useLocale();
  const title = draft.hostNames.length
    ? new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(draft.hostNames)
    : t('untitled');
  const remainingKey = draft.resumeAt === 'type' ? 'names' : draft.resumeAt;
  const typeKey = draft.eventType as 'wedding' | 'henna' | 'bar_mitzva' | 'bat_mitzva';

  return (
    <div className="border-primary/40 bg-card/60 flex flex-col gap-3.5 rounded-[22px] border-2 border-dashed p-4">
      <div className="flex items-center gap-3.5">
        <EventArt eventType={draft.eventType} faded className="size-16 rounded-2xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-[26px] items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 text-[13px] font-semibold whitespace-nowrap text-amber-900 dark:border-amber-700/60 dark:bg-amber-950 dark:text-amber-200">
              {t('unfinished')}
            </span>
            {draft.eventType && (
              <span className="text-muted-foreground text-[13px]">{tTypes(typeKey)}</span>
            )}
          </div>
          <h3 className="truncate text-lg font-bold">{title}</h3>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div
          role="progressbar"
          aria-label={t('progress', { current: draft.current, total: draft.total })}
          aria-valuenow={draft.current}
          aria-valuemin={1}
          aria-valuemax={draft.total}
          className="flex w-[120px] gap-1.5"
        >
          {Array.from({ length: draft.total }, (_, i) => (
            <div
              key={i}
              className={cn(
                'h-[5px] rounded-full',
                i + 1 === draft.current ? 'grow-[2.2]' : 'grow',
                i + 1 <= draft.current ? 'bg-primary' : 'bg-muted',
              )}
            />
          ))}
        </div>
        <span className="text-muted-foreground text-[13px]">{t(`remaining.${remainingKey}`)}</span>
      </div>
      <Link
        href="/app/new"
        className="bg-primary text-primary-foreground flex h-12 w-full items-center justify-center rounded-full px-4 text-[15px] font-bold shadow-[0_6px_16px_color-mix(in_oklab,var(--primary)_30%,transparent)]"
      >
        {t('resume')}
      </Link>
    </div>
  );
}

function EmptyWelcome({ firstName }: { firstName?: string }) {
  const t = useTranslations('eventsPage');
  const perks = [
    { key: 'rsvp', Icon: MessageCircleHeart },
    { key: 'seating', Icon: LayoutGrid },
    { key: 'budget', Icon: Wallet },
  ] as const;

  return (
    <div className="flex flex-1 flex-col justify-center">
      <div className="mx-auto flex max-w-md flex-col items-center gap-[22px] text-center">
        <div className="flex flex-col items-center gap-2">
          {firstName && (
            <p className="text-primary -mb-1 text-[17px] font-semibold">
              {t('greeting', { name: firstName })}
            </p>
          )}
          <h2 className="text-[28px] leading-tight font-extrabold text-balance">{t('emptyTitle')}</h2>
          <p className="text-muted-foreground text-base">{t('emptySubtitle')}</p>
        </div>
        <Link
          href="/app/new"
          className="bg-primary text-primary-foreground mt-1 flex h-14 items-center justify-center gap-2.5 rounded-full px-5 text-[17px] font-bold shadow-[0_6px_16px_color-mix(in_oklab,var(--primary)_30%,transparent)]"
        >
          <Plus className="size-5" strokeWidth={2.4} />
          <span>{t('create')}</span>
        </Link>
        <ul className="flex flex-wrap justify-center gap-2">
          {perks.map(({ key, Icon }) => (
            <li
              key={key}
              className="text-muted-foreground inline-flex h-[26px] items-center gap-1.5 rounded-full border px-2.5 text-[13px] font-semibold whitespace-nowrap"
            >
              <Icon className="size-[15px]" aria-hidden />
              {t(`perks.${key}`)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
