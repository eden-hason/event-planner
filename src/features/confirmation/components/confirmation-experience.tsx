'use client';

import { useState } from 'react';
import Image from 'next/image';
import { InvitationImageViewer } from '@/components/invitation-image-viewer';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  Clock,
  ImageIcon,
  MapPin,
  Minus,
  Plus,
  Send,
  X,
} from 'lucide-react';

import { submitConfirmation } from '../actions';
import { buildMealOptions } from '../utils/meal-options';
import {
  formatMealCounts,
  normalizeMealCounts,
  totalMeals,
  type MealCounts,
} from '../utils/meal-counts';
import { RSVP_CLOSED_MESSAGE } from '../utils/rsvp-cutoff';
import type { ConfirmationPageData } from '../schemas';
import type { MealChoice } from '@/lib/meal-choices';
// Deep import: a pure leaf module, and the events barrel carries Server Actions.
import {
  transportationGroupFor,
  transportationWording,
} from '@/features/events/utils/transportation-question';

/**
 * The stepper's ceiling. A party larger than this is a conversation with the
 * hosts rather than a number a guest sets on their own.
 */
const MAX_GUESTS = 12;

/** Shared shape of the ruled rows - the same list the reminder page draws. */
function DetailRow({
  icon,
  label,
  children,
}: {
  icon?: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-border flex items-center gap-3.5 border-b px-1 py-[18px]">
      {icon}
      <span className="shrink-0 text-[15px] text-[oklch(0.442_0.014_285.9)]">
        {label}
      </span>
      <span className="ms-auto text-end text-base font-medium tabular-nums">
        {children}
      </span>
    </div>
  );
}

function clampCount(amount: number | undefined): number {
  return Math.min(MAX_GUESTS, Math.max(1, amount || 1));
}

/**
 * The two times an event can carry, under the names the type gives them.
 *
 * A mitzva's reception is the aliya and its ceremony slot is the party, so the
 * same two columns have to be read out differently or the guest is told the
 * wrong thing about their own evening.
 */
function buildTimeRows(
  event: ConfirmationPageData['event'],
): { label: string; value: string }[] {
  const isMitzva =
    event.eventType === 'bar_mitzva' || event.eventType === 'bat_mitzva';

  const rows: { label: string; value: string }[] = [];
  if (event.receptionTime) {
    rows.push({
      label: isMitzva ? 'עלייה לתורה' : 'קבלת פנים',
      value: event.receptionTime,
    });
  }
  if (event.ceremonyTime) {
    rows.push({
      label: isMitzva ? 'מסיבה וריקודים' : 'חופה',
      value: event.ceremonyTime,
    });
  }
  return rows;
}

/**
 * The page a guest lands on from their invitation link: the event first, then
 * the one thing we are asking them for.
 *
 * Deliberately not templated. The RSVP is the only transaction the product has
 * with a guest, so it gets one drawing that the hosts cannot break, rather than
 * a design each event picks - which is also why the page carries no navigation
 * to the venue: that lives on the reminder, sent when it is useful.
 */
export function ConfirmationExperience({
  token,
  data,
  preview = false,
}: {
  token: string;
  data: ConfirmationPageData;
  /**
   * Opened through an event's preview token rather than a Guest's: the page
   * plays out in full, but no answer ever reaches the server.
   */
  preview?: boolean;
}) {
  const { guest, event } = data;

  const mealOptions = buildMealOptions(event.guestExperience);
  const lockGuestCount = event.guestExperience?.lockGuestCount ?? false;
  const askTransportation = event.guestExperience?.askTransportation ?? false;
  const timeRows = buildTimeRows(event);

  // UTC keeps the rendered day stable: event_date is stored as midnight UTC,
  // and this formats in the guest's own browser, so an unpinned render showed
  // guests west of UTC a different day than the message that sent them here.
  const dateLabel = event.eventDate
    ? new Intl.DateTimeFormat('he-IL', {
        dateStyle: 'full',
        timeZone: 'UTC',
      }).format(new Date(event.eventDate))
    : null;

  const [choice, setChoice] = useState<'confirmed' | 'declined' | null>(
    guest.rsvpStatus === 'pending' ? null : guest.rsvpStatus,
  );
  // The invited amount is not offered as the answer (ADR 0023) - the guest says
  // how many are coming, as in the chat. It shows only where it is not a
  // suggestion: the guest's own earlier answer, or a count the host locked.
  const [count, setCount] = useState(() =>
    lockGuestCount || guest.rsvpStatus === 'confirmed' ? clampCount(guest.amount) : 1,
  );
  const [meals, setMeals] = useState<MealCounts>(guest.mealCounts);
  // The meal list is optional and long enough to bury the submit button, so it
  // opens only for guests who care - or who already picked something.
  const [mealOpen, setMealOpen] = useState(totalMeals(guest.mealCounts) > 0);
  // Special Meals never outnumber the Guests coming (see Special Meal), so a
  // lower count trims them rather than leaving a total the record cannot hold.
  const visibleMeals = normalizeMealCounts(meals, {
    amount: count,
    allowed: mealOptions.map((option) => option.id),
  });
  const mealsLeft = count - totalMeals(visibleMeals);
  // A lower count trims the meals for good, so raising it again does not
  // quietly bring back meals the guest already saw removed.
  const changeCount = (next: number) => {
    setCount(next);
    setMeals(normalizeMealCounts(visibleMeals, { amount: next }));
  };
  const setMealCount = (type: MealChoice, next: number) =>
    setMeals(() => {
      const updated = { ...visibleMeals };
      if (next > 0) updated[type] = next;
      else delete updated[type];
      return updated;
    });
  // Unticked unless the Guest already asked for it - here or in the chat.
  const [wantsTransport, setWantsTransport] = useState(guest.needsTransportation === true);
  // A guest who already answered lands on their answer, not on a form asking
  // again - the reason they reopened the link is usually to check or change it.
  const [done, setDone] = useState(guest.rsvpStatus !== 'pending');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const detailsOpen = choice === 'confirmed';
  const mealVisible = mealOptions.length > 0;
  // The answer as the success state shows it - what is on file, or what was
  // just sent - so the group follows the "yes" the Guest is looking at.
  const transportationGroup = transportationGroupFor({
    askTransportation,
    groupUrl: event.guestExperience?.transportationGroupUrl,
    rsvpStatus: choice,
    needsTransportation: wantsTransport,
  });

  const handleSubmit = async () => {
    if (!choice || pending) return;
    setPending(true);
    setError('');

    if (preview) {
      setDone(true);
      setPending(false);
      return;
    }

    const formData = new FormData();
    formData.set('token', token);
    formData.set('rsvpStatus', choice);
    if (choice === 'confirmed') {
      formData.set('guestCount', String(count));
      formData.set('mealCounts', JSON.stringify(visibleMeals));
      // Only read by the server when the Event asks the question. The Guest
      // saw it and submitted, so an unticked box is their "no".
      formData.set('needsTransportation', wantsTransport ? 'yes' : 'no');
    }

    try {
      const result = await submitConfirmation(null, formData);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setDone(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      dir="rtl"
      // theme-locked-light: a guest opens this from an SMS/WhatsApp link,
      // anonymously - see the comment above `.theme-locked-light` in
      // globals.css.
      className="theme-locked-light flex min-h-dvh justify-center px-5 pb-10 font-rubik text-[oklch(0.21_0.006_285.9)]"
      style={{
        background:
          'radial-gradient(120% 70% at 50% 0%, #FFF3F8 0%, rgba(255,243,248,0) 62%), radial-gradient(90% 55% at 50% 100%, #FBF4EC 0%, rgba(251,244,236,0) 70%), #FBF8F5',
      }}
    >
      {/* The event resolves in reading order on load; the answer, which only
          appears once it has been given, arrives on its own shorter beat. */}
      <style>{`
        @keyframes rsvp-rise-in {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes rsvp-reveal-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes rsvp-pop-in {
          0% { opacity: 0; transform: scale(0.82); }
          60% { transform: scale(1.04); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes rsvp-draw-check {
          from { stroke-dashoffset: 32; }
          to { stroke-dashoffset: 0; }
        }
        .rsvp-rise { animation: rsvp-rise-in 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .rsvp-reveal { animation: rsvp-reveal-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .rsvp-pop { animation: rsvp-pop-in 0.55s 0.05s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .rsvp-draw { stroke-dasharray: 32; animation: rsvp-draw-check 0.5s 0.35s cubic-bezier(0.16, 1, 0.3, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .rsvp-rise, .rsvp-reveal, .rsvp-pop, .rsvp-draw { animation: none; }
        }
      `}</style>

      {preview ? (
        <div className="fixed inset-x-0 top-0 z-10 bg-[oklch(0.21_0.006_285.9)] px-4 py-2 text-center text-[13px] font-medium text-white">
          תצוגה מקדימה · תשובות לא נשמרות
        </div>
      ) : null}

      <main className="flex min-h-dvh w-full max-w-[600px] flex-col items-center pb-10">
        {event.titlePrefix ? (
          <p
            className="text-muted-foreground rsvp-rise mt-[86px] text-[13px] font-medium tracking-[0.16em]"
            style={{ animationDelay: '0.1s' }}
          >
            {event.titlePrefix}
          </p>
        ) : null}

        <h1
          className="rsvp-rise mt-3.5 text-center text-[clamp(38px,12vw,60px)] leading-[1.05] font-semibold tracking-[-0.035em] text-pretty"
          style={{
            animationDelay: '0.18s',
            marginTop: event.titlePrefix ? undefined : '86px',
          }}
        >
          {event.hosts.map((host, index) => (
            <span key={host}>
              {index > 0 ? (
                <span className="text-primary-strong font-normal"> &amp; </span>
              ) : null}
              {host}
            </span>
          ))}
        </h1>

        <div
          className="border-border rsvp-rise mt-10 w-full border-t"
          style={{ animationDelay: '0.3s' }}
        >
          {dateLabel ? (
            <DetailRow
              icon={<Calendar className="text-primary-strong size-[19px] shrink-0" />}
              label="תאריך"
            >
              {dateLabel}
            </DetailRow>
          ) : null}

          {timeRows.map((row) => (
            <DetailRow
              key={row.label}
              icon={<Clock className="text-primary-strong size-[19px] shrink-0" />}
              label={row.label}
            >
              <span dir="ltr">{row.value}</span>
            </DetailRow>
          ))}

          {event.location?.name ? (
            <DetailRow
              icon={<MapPin className="text-primary-strong size-[19px] shrink-0" />}
              label="מקום"
            >
              {event.location.name}
            </DetailRow>
          ) : null}

          {event.invitationImageUrl ? (
            // A row rather than the image itself, so the answer stays near the
            // top. Guests often arrive from an SMS, which cannot carry it.
            <DetailRow
              icon={<ImageIcon className="text-primary-strong size-[19px] shrink-0" />}
              label="הזמנה"
            >
              <InvitationImageViewer src={event.invitationImageUrl}>
                {/* Padded out to a full thumb target, then pulled back so the
                    row keeps the height of the others. */}
                <button
                  type="button"
                  className="text-primary-strong -mx-2 -my-3 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-2 font-semibold underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-primary-strong/40 focus-visible:outline-none [-webkit-tap-highlight-color:transparent] active:opacity-70"
                >
                  צפייה בהזמנה
                  <ChevronLeft className="size-4 shrink-0" aria-hidden />
                </button>
              </InvitationImageViewer>
            </DetailRow>
          ) : null}
        </div>

        {done ? (
          <section className="rsvp-reveal mt-10 flex w-full flex-col items-center">
            <div
              className={`rsvp-pop flex size-[72px] items-center justify-center rounded-full ${
                choice === 'declined' ? 'bg-muted' : 'bg-[#FDF0F7]'
              }`}
            >
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={
                  choice === 'declined'
                    ? 'text-muted-foreground'
                    : 'text-primary-strong'
                }
                aria-hidden
              >
                <path
                  className="rsvp-draw"
                  d={
                    choice === 'declined'
                      ? 'M18 6 6 18 M6 6l12 12'
                      : 'M20 6 9 17l-5-5'
                  }
                />
              </svg>
            </div>

            <h2
              className="rsvp-reveal mt-[22px] text-center text-[26px] font-semibold tracking-[-0.02em]"
              style={{ animationDelay: '0.15s' }}
            >
              {choice === 'declined' ? 'קיבלנו - תודה שעדכנתם' : 'ההגעה אושרה'}
            </h2>
            {/* The answer itself heads the summary, so a guest who reopens the
                link reads it off the same list as the rest of their details. */}
            <div
              className="border-border rsvp-reveal mt-7 w-full border-t"
              style={{ animationDelay: '0.3s' }}
            >
              <DetailRow label="סטטוס">
                {choice === 'declined' ? 'לא מגיעים' : 'מגיעים'}
              </DetailRow>
              {choice === 'confirmed' ? (
                <>
                  <DetailRow label="מספר אורחים">{count}</DetailRow>
                  {mealVisible && totalMeals(visibleMeals) > 0 ? (
                    <DetailRow label="מנות מיוחדות">
                      {formatMealCounts(visibleMeals)}
                    </DetailRow>
                  ) : null}
                  {askTransportation && wantsTransport ? (
                    <DetailRow label="הסעה">כן</DetailRow>
                  ) : null}
                </>
              ) : null}
            </div>

            {transportationGroup ? (
              // The Transportation Group, for a confirmed "yes" however it was
              // given. On a phone the link hands over to WhatsApp.
              <a
                href={transportationGroup}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary text-primary-foreground rsvp-reveal mt-7 box-border flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-xl px-4 text-base font-semibold tracking-[-0.01em] shadow-[0_6px_18px_-8px_var(--primary)]"
                style={{ animationDelay: '0.34s' }}
              >
                הצטרפות לקבוצת ההסעה
              </a>
            ) : null}

            {event.rsvpOpen ? (
              <button
                type="button"
                onClick={() => setDone(false)}
                className="text-muted-foreground rsvp-reveal mt-[26px] cursor-pointer px-2 py-3 text-sm font-medium underline underline-offset-4"
                style={{ animationDelay: '0.38s' }}
              >
                עדכון התשובה
              </button>
            ) : (
              <p
                className="text-muted-foreground rsvp-reveal mt-[26px] px-2 text-center text-sm text-pretty"
                style={{ animationDelay: '0.38s' }}
              >
                {RSVP_CLOSED_MESSAGE}
              </p>
            )}
          </section>
        ) : !event.rsvpOpen ? (
          // Past the RSVP Cutoff with no answer on file: nothing to fill in.
          <section className="rsvp-reveal mt-10 w-full">
            <p className="text-center text-[17px] leading-[1.6] font-medium text-pretty text-[oklch(0.37_0.012_285.9)]">
              {RSVP_CLOSED_MESSAGE}
            </p>
          </section>
        ) : (
          <section
            className="rsvp-rise mt-10 w-full"
            style={{ animationDelay: '0.44s' }}
          >
            {data.attachment ? (
              // What the message carried, for a Guest who came from an SMS,
              // which cannot (current Message Plan, ADR 0053).
              <div className="mb-8 overflow-hidden rounded-2xl border border-border bg-muted">
                {data.attachment.type === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a remote upload of unknown size
                  <img
                    src={data.attachment.url}
                    alt="ההזמנה"
                    className="block h-auto w-full"
                  />
                ) : (
                  <video
                    src={data.attachment.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="block h-auto w-full"
                  />
                )}
              </div>
            ) : null}
            <p className="text-center text-[18px] leading-[1.6] font-medium text-[oklch(0.37_0.012_285.9)]">
              נשמח לדעת אם תגיעו
            </p>

            <div className="mt-[18px] flex gap-3">
              {(
                [
                  { value: 'confirmed', label: 'נגיע בשמחה', Icon: Check },
                  { value: 'declined', label: 'לא נוכל להגיע', Icon: X },
                ] as const
              ).map(({ value, label, Icon }) => {
                const active = choice === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setChoice(value);
                      if (value === 'declined') setMeals({});
                    }}
                    className={`box-border flex min-h-[62px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl border px-3.5 text-base font-semibold tracking-[-0.01em] transition-all duration-200 ${
                      active
                        ? 'border-primary-strong text-primary-strong bg-[#FDF0F7]'
                        : 'border-border bg-white'
                    }`}
                  >
                    <Icon className="size-5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Collapsed with grid rows rather than a max-height guess, so the
                panel measures whatever the event's meal list actually is. */}
            <div
              className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ gridTemplateRows: detailsOpen ? '1fr' : '0fr' }}
              aria-hidden={!detailsOpen}
            >
              <div
                className={`overflow-hidden transition-opacity duration-300 ${
                  detailsOpen ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="flex items-center gap-3.5 px-1 pt-6">
                  <span className="flex-1 text-[17px] font-semibold tracking-[-0.01em]">
                    כמה אורחים תגיעו?
                  </span>
                  {lockGuestCount ? (
                    // The host fixed the party size, so the number is stated
                    // rather than offered - a stepper that refuses to move
                    // reads as broken.
                    <span className="text-[19px] font-semibold tabular-nums">
                      {count}
                    </span>
                  ) : (
                    // Ruled into three cells so each control reads as its own
                    // target - a flat row of glyphs was easy to miss as a
                    // thing you could press.
                    <div className="border-border flex items-stretch overflow-hidden rounded-xl border bg-white">
                      <button
                        type="button"
                        aria-label="פחות"
                        disabled={count <= 1}
                        onClick={() => changeCount(Math.max(1, count - 1))}
                        className="hover:bg-muted active:bg-muted flex size-12 shrink-0 cursor-pointer items-center justify-center text-[oklch(0.21_0.006_285.9)] transition-colors disabled:cursor-not-allowed disabled:text-[oklch(0.75_0.01_285.9)] disabled:hover:bg-transparent"
                      >
                        <Minus className="size-5" strokeWidth={2.4} />
                      </button>
                      <span className="border-border flex w-14 items-center justify-center border-x text-[19px] font-semibold tabular-nums">
                        {count}
                      </span>
                      <button
                        type="button"
                        aria-label="עוד"
                        disabled={count >= MAX_GUESTS}
                        onClick={() =>
                          changeCount(Math.min(MAX_GUESTS, count + 1))
                        }
                        className="hover:bg-muted active:bg-muted flex size-12 shrink-0 cursor-pointer items-center justify-center text-[oklch(0.21_0.006_285.9)] transition-colors disabled:cursor-not-allowed disabled:text-[oklch(0.75_0.01_285.9)] disabled:hover:bg-transparent"
                      >
                        <Plus className="size-5" strokeWidth={2.4} />
                      </button>
                    </div>
                  )}
                </div>

                {mealVisible ? (
                  <div className="px-1 pt-[22px]">
                    <button
                      type="button"
                      aria-expanded={mealOpen}
                      onClick={() => setMealOpen((open) => !open)}
                      className="flex w-full cursor-pointer items-center gap-2 text-start"
                    >
                      <span className="text-[15px] font-medium">מנות מיוחדות</span>
                      <span className="text-muted-foreground text-[13px]">
                        {totalMeals(visibleMeals) > 0
                          ? formatMealCounts(visibleMeals)
                          : 'אופציונלי'}
                      </span>
                      <ChevronDown
                        className={`text-muted-foreground ms-auto size-5 shrink-0 transition-transform duration-300 ${
                          mealOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden
                      />
                    </button>

                    <div
                      className="grid transition-[grid-template-rows] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ gridTemplateRows: mealOpen ? '1fr' : '0fr' }}
                      aria-hidden={!mealOpen}
                    >
                      <div
                        className={`overflow-hidden transition-opacity duration-300 ${
                          mealOpen ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        {count === 1 ? (
                          // One Guest, one answer: a choice, not a count.
                          <div className="mt-3 grid grid-cols-2 gap-2.5">
                            {mealOptions.map((option) => {
                              const type = option.id as MealChoice;
                              const active = Boolean(visibleMeals[type]);
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  aria-pressed={active}
                                  tabIndex={mealOpen ? undefined : -1}
                                  onClick={() => setMeals(active ? {} : { [type]: 1 })}
                                  className={`box-border flex min-h-[54px] cursor-pointer items-center justify-center rounded-xl border px-3 text-base font-medium transition-all duration-200 ${
                                    active
                                      ? 'border-primary-strong text-primary-strong bg-[#FDF0F7]'
                                      : 'border-border bg-white'
                                  }`}
                                >
                                  {option.label}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          // Several Guests: how many of each, capped so the
                          // meals never outnumber the people.
                          <div className="border-border mt-3 overflow-hidden rounded-xl border bg-white">
                            {mealOptions.map((option, index) => {
                              const type = option.id as MealChoice;
                              const value = visibleMeals[type] ?? 0;
                              return (
                                <div
                                  key={option.id}
                                  className={`flex items-center gap-3 px-4 py-2 ${
                                    index > 0 ? 'border-border border-t' : ''
                                  }`}
                                >
                                  <span className="flex-1 text-base font-medium">
                                    {option.label}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`פחות ${option.label}`}
                                    tabIndex={mealOpen ? undefined : -1}
                                    disabled={value <= 0}
                                    onClick={() => setMealCount(type, value - 1)}
                                    className="hover:bg-muted flex size-10 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:text-[oklch(0.75_0.01_285.9)] disabled:hover:bg-transparent"
                                  >
                                    <Minus className="size-4" strokeWidth={2.4} />
                                  </button>
                                  <span className="w-6 text-center text-[17px] font-semibold tabular-nums">
                                    {value}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`עוד ${option.label}`}
                                    tabIndex={mealOpen ? undefined : -1}
                                    disabled={mealsLeft <= 0}
                                    onClick={() => setMealCount(type, value + 1)}
                                    className="hover:bg-muted flex size-10 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:text-[oklch(0.75_0.01_285.9)] disabled:hover:bg-transparent"
                                  >
                                    <Plus className="size-4" strokeWidth={2.4} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}

                {askTransportation ? (
                  // An opt-in, so a checkbox rather than a yes/no pair: the
                  // form saves on submit, and unticked is sent as "no".
                  <label className="border-border mx-1 mt-[22px] flex min-h-[54px] cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 py-3">
                    <input
                      type="checkbox"
                      checked={wantsTransport}
                      tabIndex={detailsOpen ? undefined : -1}
                      onChange={(e) => setWantsTransport(e.target.checked)}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden
                      className={`flex size-[22px] shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-200 peer-focus-visible:ring-[3px] peer-focus-visible:ring-primary-strong/40 ${
                        wantsTransport
                          ? 'border-primary-strong bg-primary text-primary-foreground'
                          : 'border-[oklch(0.75_0.01_285.9)] bg-white'
                      }`}
                    >
                      {wantsTransport ? <Check className="size-4" strokeWidth={3} /> : null}
                    </span>
                    {/* The Owner's wording as written, line breaks and all. */}
                    <span className="text-[15px] font-medium whitespace-pre-line">
                      {transportationWording(
                        event.guestExperience?.transportationWording,
                        'checkbox',
                      )}
                    </span>
                  </label>
                ) : null}
              </div>
            </div>

            {error ? (
              <p className="text-destructive mt-4 text-center text-sm">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!choice || pending}
              className={`mt-7 box-border flex min-h-[62px] w-full items-center justify-center gap-2.5 rounded-xl border border-transparent text-lg font-semibold tracking-[-0.01em] transition-all duration-200 ${
                choice
                  ? 'bg-primary text-primary-foreground cursor-pointer shadow-[0_6px_18px_-8px_var(--primary)]'
                  : 'bg-muted text-muted-foreground cursor-not-allowed'
              } ${pending ? 'opacity-70' : ''}`}
            >
              <Send className="size-[18px] shrink-0" aria-hidden />
              <span>{pending ? 'שולח...' : 'שליחה'}</span>
            </button>
          </section>
        )}

        <p
          className="rsvp-rise mt-auto flex items-center gap-2 pt-14 text-[11px] font-medium tracking-[0.18em] text-[oklch(0.62_0.014_285.9)] uppercase"
          style={{ animationDelay: '0.5s' }}
        >
          <span>מופעל על ידי</span>
          {/* The lockup reads left-to-right in either direction, as a logotype
              does - same treatment as the reminder page's. */}
          <span dir="ltr" className="flex items-center gap-1.5">
            <Image
              src="/kululu-logo-gray.svg"
              alt=""
              width={23}
              height={18}
              className="h-[18px] w-auto shrink-0"
              aria-hidden
            />
            <span>Kululu</span>
          </span>
        </p>
      </main>
    </div>
  );
}
