'use client';

import { useEffect, useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  IconAlertTriangle,
  IconCalendarPlus,
  IconCheck,
  IconChecklist,
  IconChevronRight,
  IconCloudUpload,
  IconCoin,
  IconGift,
  IconList,
  IconMessage,
  IconPhoneX,
  IconPhoto,
  IconPlus,
  IconSettings,
  IconSparkles,
  IconUserPlus,
  IconUsers,
  type Icon,
} from '@tabler/icons-react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { useRecordPackage } from '@/features/billing';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { sendHomeTestMessage, type SendTestMessageState } from '../actions/test-message';
import type { FeaturedActionKey } from '../types';
import { useSaveEvent } from '@/features/auth';
import { InstallCard } from '@/features/install-app';

export type FeaturedActionView = {
  key: FeaturedActionKey;
  label: string;
  why: string;
};

/**
 * How each Featured Action looks and where it goes. `path` is the page under
 * /app/[eventId] a card links to; an action without one plays out inline on
 * the card (see `onInlineClick`).
 */
const ACTION_UI: Record<
  FeaturedActionKey,
  { icon: Icon; path?: string; urgent?: boolean }
> = {
  package: { icon: IconAlertTriangle, urgent: true },
  planAsk: { icon: IconCalendarPlus, path: 'schedules', urgent: true },
  numbers: { icon: IconPhoneX, path: 'guests?issue=numbers', urgent: true },
  details: { icon: IconSettings, path: 'details' },
  groups: { icon: IconList, path: 'guests?tab=groups' },
  invitationImage: { icon: IconPhoto, path: 'details' },
  collaborator: { icon: IconUserPlus, path: 'collaborate' },
  health: { icon: IconChecklist },
  test: { icon: IconMessage },
  seating: { icon: IconUsers, path: 'seating' },
  gifting: { icon: IconGift, path: 'gifting' },
  budget: { icon: IconCoin, path: 'budget' },
  addGuest: { icon: IconPlus, path: 'guests?add=1' },
  ai: { icon: IconSparkles },
  viewList: { icon: IconUsers, path: 'guests' },
};

function HealthTile({
  count,
  label,
  hint,
  href,
  tone,
  noneFound,
}: {
  count: number;
  label: string;
  hint: string;
  href: string;
  tone: 'pending' | 'declined';
  noneFound: string;
}) {
  // A zero is not a finding: it gets no warning colour and nothing to open.
  if (count === 0) {
    return (
      <div className="bg-muted text-muted-foreground flex flex-col gap-0.5 rounded-[10px] px-3 py-2.5 text-start">
        <span className="flex items-center gap-1 text-xl font-extrabold">
          <IconCheck className="size-4" strokeWidth={2.5} />0
        </span>
        <span className="text-xs font-semibold">{label}</span>
        <span className="text-[11px]">{noneFound}</span>
      </div>
    );
  }
  return (
    <Link
      href={href}
      className={cn(
        'flex flex-col gap-0.5 rounded-[10px] px-3 py-2.5 text-start',
        tone === 'pending'
          ? 'bg-rsvp-pending-tint text-rsvp-pending-strong'
          : 'bg-rsvp-declined-tint text-rsvp-declined-strong',
      )}
    >
      <span className="text-xl font-extrabold">{count}</span>
      <span className="text-xs font-semibold">{label}</span>
      <span className="text-[11px]">{hint}</span>
    </Link>
  );
}

/**
 * Set on the way to Save by a Visitor who tapped the Test Message, so they come
 * back to it with the send panel open rather than having to find it again.
 */
const OPEN_TEST_PARAM = 'test';

type TestState =
  | { step: 'closed' }
  | { step: 'confirm'; error?: Extract<SendTestMessageState, { success: false }>['reason'] }
  | { step: 'sent'; phone: string };

export function FeaturedActionList({
  eventId,
  title,
  subtitle,
  actions,
  maskedPhone,
  health,
}: {
  eventId: string;
  title: string;
  subtitle: string;
  actions: FeaturedActionView[];
  maskedPhone: string | null;
  health: { duplicates: number; noPhone: number };
}) {
  const t = useTranslations('home.mobile');
  const [test, setTest] = useState<TestState>({ step: 'closed' });
  const [healthOpen, setHealthOpen] = useState(false);
  const { openSheet: openPackageSheet } = useRecordPackage();
  const router = useRouter();
  const [phoneInput, setPhoneInput] = useState('');
  const [sending, startSending] = useTransition();
  const { isVisitor, openSave, requireSaved } = useSaveEvent();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const needsPhone = !maskedPhone;
  const testOffered = actions.some((action) => action.key === 'test');
  const reopenTest = !isVisitor && searchParams.get(OPEN_TEST_PARAM) === '1';

  useEffect(() => {
    if (!reopenTest) return;
    // Opened only while a test can still go out; the param is dropped either
    // way, so a reload or a shared link does not reopen it.
    if (testOffered) setTest({ step: 'confirm' });
    const rest = new URLSearchParams(searchParams);
    rest.delete(OPEN_TEST_PARAM);
    router.replace(rest.size > 0 ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [reopenTest, testOffered, searchParams, pathname, router]);
  const listHref = `/app/${eventId}/guests`;

  const sendTest = () => {
    startSending(async () => {
      const result = await sendHomeTestMessage(eventId, needsPhone ? phoneInput : undefined);
      if (result.success) {
        setTest({ step: 'sent', phone: maskedPhone ?? phoneInput });
      } else {
        setTest({ step: 'confirm', error: result.reason });
      }
    });
  };

  const onInlineClick = (key: FeaturedActionKey) => {
    if (key === 'test') {
      // A test goes to a real phone: a Visitor saves first (ADR 0028), and
      // comes back here with the panel open.
      if (!requireSaved('test', { [OPEN_TEST_PARAM]: '1' })) return;
      setTest((prev) => (prev.step === 'closed' ? { step: 'confirm' } : { step: 'closed' }));
    } else if (key === 'health') {
      setHealthOpen((open) => !open);
    } else if (key === 'package') {
      openPackageSheet({ onShowOutside: () => router.push(`${listHref}?package=outside`) });
    } else if (key === 'ai') {
      window.dispatchEvent(new Event('kululu:open-ai-assistant'));
    }
  };

  return (
    <section className="flex flex-col">
      {/* Above the heading, so it reads as an extra rather than one of the
          ranked actions. It brings its own space below, and collapses with it. */}
      <InstallCard />

      <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between px-0.5">
        <h2 className="text-[17px] font-bold">{title}</h2>
        <span className="text-muted-foreground text-xs">{subtitle}</span>
      </div>

      {/* A Visitor's Event lives only in this browser until it is saved, and
          every send is gated on that (ADR 0028) - so saving rides above the
          ranked actions, outside the four slots, styled to stand apart. */}
      {isVisitor && (
        <button
          type="button"
          onClick={() => openSave()}
          className="bg-primary text-primary-foreground border-primary-strong focus-visible:ring-primary-strong focus-visible:ring-offset-background relative isolate flex w-full items-center gap-3 overflow-hidden rounded-2xl border p-3.5 shadow-md transition-[filter] outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          {/* Pinned to the button's edge at a fixed scale and faded toward the
              text, so a wider card only adds plain fill. The art is drawn as
              black/white alpha, so it follows --primary in either theme. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 end-0 -z-10 w-[clamp(170px,40%,360px)] bg-[url(/save-event-card-clouds.svg)] bg-[length:auto_100%] bg-left bg-no-repeat [mask-image:linear-gradient(to_right,#000_45%,transparent)] ltr:-scale-x-100"
          />
          <span className="flex size-[42px] shrink-0 items-center justify-center rounded-xl bg-white/20">
            <IconCloudUpload className="size-[21px]" strokeWidth={1.9} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
            <span className="text-[15px] font-bold">{t('actions.save.label')}</span>
            <span className="text-primary-foreground/85 text-[13px] leading-[1.45]">
              {t('actions.save.why')}
            </span>
          </div>
          <span className="text-primary-strong flex h-9 shrink-0 items-center gap-1 rounded-full bg-white px-3.5 text-[13.5px] font-bold">
            {t('actions.save.cta')}
            <IconChevronRight className="size-4 rtl:rotate-180" />
          </span>
        </button>
      )}

      {/* Wide: two columns of the same row cards, top-aligned so an inline
          expansion grows only its own cell. */}
      <div className="home-wide:grid home-wide:grid-cols-2 home-wide:items-start home-wide:gap-x-3 flex flex-col gap-2.5">
      {actions.map((action, i) => {
        const { icon: IconComponent, path, urgent = false } = ACTION_UI[action.key];
        // Wide, an odd card out at the end spans both columns so no row reads
        // as half empty.
        const fullRow = actions.length % 2 === 1 && i === actions.length - 1;
        const href = path ? `/app/${eventId}/${path}` : null;
        const open =
          (action.key === 'test' && test.step !== 'closed') ||
          (action.key === 'health' && healthOpen);
        const badge = action.key === 'test' ? t('actions.test.badge') : null;

        const inner = (
          <>
            <span
              className={cn(
                'flex size-[42px] shrink-0 items-center justify-center rounded-xl',
                urgent ? 'bg-warning-tint text-warning-strong' : 'bg-primary/15 text-primary-strong',
              )}
            >
              <IconComponent className="size-[21px]" strokeWidth={1.9} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-bold">
                  {action.label}
                </span>
                {urgent && (
                  <span className="bg-warning-tint text-warning-strong rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap">
                    {t('actions.urgent')}
                  </span>
                )}
                {badge && (
                  <span className="bg-rsvp-confirmed-tint text-rsvp-confirmed-strong rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap">
                    {badge}
                  </span>
                )}
              </div>
              <span className="text-muted-foreground text-[13px] leading-[1.45]">
                {action.why}
              </span>
            </div>
            <IconChevronRight className="text-muted-foreground size-[18px] shrink-0 rtl:rotate-180" />
          </>
        );

        const rowClass =
          'focus-visible:ring-primary-strong flex w-full items-center gap-3 rounded-2xl p-3.5 outline-none focus-visible:ring-2 focus-visible:ring-inset';

        return (
          <div
            key={action.key}
            className={cn(
              'bg-card hover:bg-primary/[0.03] overflow-hidden rounded-2xl border transition-colors',
              fullRow && 'home-wide:col-span-2',
              urgent
                ? 'border-warning hover:border-warning-strong'
                : open
                  ? 'border-primary-strong'
                  : 'border-border hover:border-primary-strong/40',
            )}
          >
            {href ? (
              <Link href={href} className={rowClass}>
                {inner}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => onInlineClick(action.key)}
                aria-expanded={action.key === 'test' || action.key === 'health' ? open : undefined}
                className={rowClass}
              >
                {inner}
              </button>
            )}

            {action.key === 'test' && test.step === 'confirm' && (
              <div className="bg-muted mx-3.5 mb-3.5 flex flex-col gap-2.5 rounded-xl px-3.5 py-3">
                <div className="flex items-start gap-2.5">
                  <span className="bg-rsvp-confirmed-tint text-rsvp-confirmed-strong flex size-[26px] shrink-0 items-center justify-center rounded-full">
                    <IconCheck className="size-3.5" strokeWidth={2.5} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-bold">
                      {needsPhone
                        ? t('testMessage.phoneTitle')
                        : t.rich('testMessage.confirmTitle', {
                            phone: maskedPhone,
                            ltr: (chunks) => <span dir="ltr">{chunks}</span>,
                          })}
                    </span>
                    <span className="text-muted-foreground text-[12.5px]">
                      {needsPhone ? t('testMessage.phoneHint') : t('testMessage.confirmBody')}
                    </span>
                  </div>
                </div>
                {needsPhone && (
                  <Input
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder={t('testMessage.phonePlaceholder')}
                    className="bg-card h-11 text-base"
                  />
                )}
                {test.error && (
                  <span className="text-rsvp-declined-strong text-[12.5px] font-medium">
                    {t(`testMessage.errors.${test.error}`)}
                  </span>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={sendTest}
                    disabled={sending || (needsPhone && !phoneInput.trim())}
                    className="bg-primary text-primary-foreground h-[42px] flex-1 rounded-[10px] text-sm font-semibold disabled:opacity-60"
                  >
                    {sending ? t('testMessage.sending') : t('testMessage.send')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTest({ step: 'closed' })}
                    className="border-border h-[42px] rounded-[10px] border px-3.5 text-sm font-medium"
                  >
                    {t('testMessage.cancel')}
                  </button>
                </div>
              </div>
            )}

            {action.key === 'test' && test.step === 'sent' && (
              <div className="bg-rsvp-confirmed-tint mx-3.5 mb-3.5 flex items-center gap-2.5 rounded-xl px-3.5 py-3">
                <span className="bg-rsvp-confirmed flex size-[26px] shrink-0 items-center justify-center rounded-full text-white">
                  <IconCheck className="size-3.5" strokeWidth={2.5} />
                </span>
                <div className="text-rsvp-confirmed-strong flex flex-col gap-px">
                  <span className="text-sm font-bold">{t('testMessage.sentTitle')}</span>
                  <span className="text-[12.5px]">
                    {t.rich('testMessage.sentBody', {
                      phone: test.phone,
                      ltr: (chunks) => <span dir="ltr">{chunks}</span>,
                    })}
                  </span>
                </div>
              </div>
            )}

            {action.key === 'health' && healthOpen && (
              <div className="mx-3.5 mb-3.5 flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <HealthTile
                    count={health.duplicates}
                    label={t('healthCheck.duplicates')}
                    hint={t('healthCheck.duplicatesHint')}
                    href={`${listHref}?issue=duplicates`}
                    tone="pending"
                    noneFound={t('healthCheck.noneFound')}
                  />
                  <HealthTile
                    count={health.noPhone}
                    label={t('healthCheck.noPhone')}
                    hint={t('healthCheck.noPhoneHint')}
                    href={`${listHref}?issue=no-phone`}
                    tone="declined"
                    noneFound={t('healthCheck.noneFound')}
                  />
                </div>
                <Link
                  href={`${listHref}?issue=all`}
                  className="border-border bg-card text-primary-strong hover:border-primary-strong/40 focus-visible:ring-primary-strong flex h-[42px] items-center justify-center gap-1 rounded-[10px] border text-[13.5px] font-semibold transition-colors outline-none focus-visible:ring-2"
                >
                  {t('healthCheck.openList')}
                  <IconChevronRight className="size-4 rtl:rotate-180" />
                </Link>
              </div>
            )}
          </div>
        );
      })}
      </div>
      </div>
    </section>
  );
}
