'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CalendarDays, MapPin } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { LocationInput } from '@/features/events/components/location-input';
import {
  createDraftEvent,
  publishDraftEvent,
  setDraftDate,
  setDraftLocation,
  setDraftNames,
} from '../../actions';
import { buildEventTitle, type EventHostNames } from '../../utils/event-title';
import { isCoupleEvent, type EventTypeKey, type Location } from '../../schemas';
import type { DraftEventResume, OnboardingStep } from '../../types';
import { ONBOARDING_STEPS } from '../../utils/onboarding-progress';
import { ONBOARDING_EVENT_TYPES } from './constants';
import {
  FLOW_FIELD,
  FlowCircleButton,
  FlowError,
  FlowField,
  FlowHeading,
  FlowPill,
  FlowProgress,
  FlowSkip,
} from '@/components/flow/flow-ui';
import { SheetCalendar } from './sheet-calendar';

/**
 * Onboarding as a sheet over the Events Page (ADR 0060), at `/app/new` so a
 * refresh or a resume lands back in it. The Events Page owns it: opening it
 * is a change of address, not a navigation (see `EventsPage`).
 *
 * Type, names, date, venue, then the payoff. Every step waits for its own
 * "Next": nothing advances on a tap, so a mis-tap is never an answer. Saves
 * happen behind the steps, never in front of them - "Next" moves on at once
 * and the write follows. Anything that failed is replayed before publishing.
 *
 * Closing leaves whatever was answered as the Draft Event, waiting on the
 * Events Page as an unfinished card.
 *
 * On a phone it rises from the bottom over a dimmed page with its action
 * pinned to the bottom; from `md` up it is a centred 560px panel.
 */

type Step = OnboardingStep | 'payoff';

type Answers = {
  eventType?: EventTypeKey;
  names: EventHostNames;
  eventDate: string | null;
  location?: Location;
};

export function OnboardingSheet({
  draft,
  onClose,
}: {
  /** An unfinished event to resume at its first unanswered question. */
  draft: DraftEventResume | null;
  /** Back to the Events Page; whatever was answered stays as the draft. */
  onClose: () => void;
}) {
  const t = useTranslations('onboarding');
  const locale = useLocale();
  const router = useRouter();

  const [answers, setAnswers] = useState<Answers>({
    eventType: (draft?.eventType as EventTypeKey) || undefined,
    names: {
      brideName: draft?.brideName,
      groomName: draft?.groomName,
      childName: draft?.childName,
    },
    eventDate: draft?.eventDate ? draft.eventDate.slice(0, 10) : null,
    location: draft?.locationName ? { name: draft.locationName } : undefined,
  });
  const [step, setStep] = useState<Step>(draft?.resumeAt ?? 'type');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPublishing, startPublishing] = useTransition();
  const [publishError, setPublishError] = useState<string | null>(null);

  /** The type the draft row has now, so "Next" only retypes on a change. */
  const savedType = useRef<EventTypeKey | undefined>(
    (draft?.eventType as EventTypeKey) || undefined,
  );

  /**
   * Answers that failed to save. Onboarding never blocks on a write, so a
   * failure is held here and replayed before publishing rather than being
   * surfaced mid-flow.
   */
  const failedSaves = useRef(new Map<OnboardingStep, () => Promise<unknown>>());

  /**
   * Resolves to the Draft Event's id. Every step after the type patches the
   * row that step creates, and a quick "Next" can land before the insert comes
   * back; saves await this rather than reading state, so nothing is dropped.
   */
  const draftIdRef = useRef<Promise<string | null>>(Promise.resolve(draft?.eventId ?? null));

  const saveInBackground = useCallback(
    (step: OnboardingStep, run: (eventId: string) => Promise<{ success: boolean }>) => {
      failedSaves.current.delete(step);
      const attempt = async () => {
        const id = await draftIdRef.current;
        if (!id) throw new Error('no draft event');
        return run(id);
      };
      void attempt()
        .then((result) => {
          if (!result.success) failedSaves.current.set(step, attempt);
        })
        .catch(() => failedSaves.current.set(step, attempt));
    },
    [],
  );

  const go = useCallback((next: Step, dir: 1 | -1 = 1) => {
    setDirection(dir);
    setStep(next);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const stepIndex = ONBOARDING_STEPS.indexOf(step as OnboardingStep);
  const back = stepIndex > 0 ? () => go(ONBOARDING_STEPS[stepIndex - 1], -1) : undefined;

  // --- answers ---------------------------------------------------------------

  const commitType = () => {
    const eventType = answers.eventType;
    if (!eventType) return;
    if (eventType !== savedType.current) {
      savedType.current = eventType;
      const created = createDraftEvent(eventType).then((result) => {
        if (result.success && result.eventId) return result.eventId;
        failedSaves.current.set('type', () => createDraftEvent(eventType));
        return null;
      });
      // Later answers await this rather than rendered state, so one given
      // before the insert returns still lands on the right row.
      draftIdRef.current = created;
    }
    go('names');
  };

  const commitNames = (names: EventHostNames) => {
    setAnswers((a) => ({ ...a, names }));
    saveInBackground('names', (id) => setDraftNames({ eventId: id, ...names }));
    go('date');
  };

  const commitDate = () => {
    const eventDate = answers.eventDate;
    if (!eventDate) return;
    saveInBackground('date', (id) => setDraftDate({ eventId: id, eventDate }));
    go('venue');
  };

  const commitNoDate = () => {
    setAnswers((a) => ({ ...a, eventDate: null }));
    // An empty date is the "no date yet" answer, not an unanswered question.
    saveInBackground('date', (id) => setDraftDate({ eventId: id, eventDate: '' }));
    go('venue');
  };

  const commitVenue = (location: Location | undefined) => {
    setAnswers((a) => ({ ...a, location }));
    saveInBackground('venue', (id) => setDraftLocation({ eventId: id, location }));
    go('payoff');
  };

  const enterWorkspace = () => {
    setPublishError(null);
    startPublishing(async () => {
      const id = await draftIdRef.current;
      if (!id) {
        setPublishError(t('payoff.failed'));
        return;
      }
      // Replay anything that failed on the way here: the one point where every
      // answer has to have landed.
      for (const [failed, retry] of failedSaves.current) {
        try {
          await retry();
          failedSaves.current.delete(failed);
        } catch {
          // Publishing anyway: a lost venue is not worth trapping them here.
        }
      }
      const result = await publishDraftEvent(id);
      if (result.success) router.replace(`/app/${id}/home`);
      else setPublishError(t('payoff.failed'));
    });
  };

  // --- render ----------------------------------------------------------------

  const title = answers.eventType
    ? buildEventTitle(answers.eventType, answers.names, locale)
    : '';

  return (
    <div
      data-kt-flow
      dir={locale === 'he' ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={title || t('type.title')}
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
    >
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 animate-[kt-scrim-in_0.3s_ease-out_both] bg-[var(--kt-scrim)]"
      />
      <div
        className={cn(
          'relative flex h-[calc(100svh-40px)] w-full flex-col overflow-hidden rounded-t-[24px] bg-background',
          'animate-[kt-sheet-up_0.45s_cubic-bezier(0.16,1,0.3,1)_both]',
          'md:h-auto md:max-h-[min(860px,calc(100svh-48px))] md:max-w-[560px] md:rounded-[28px] md:shadow-[0_24px_64px_rgba(26,11,46,0.28)]',
          'md:animate-[kt-panel-in_0.35s_cubic-bezier(0.16,1,0.3,1)_both]',
        )}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between px-5 pt-3 md:px-6">
          {back ? (
            <FlowCircleButton icon="back" label={t('back')} onClick={back} />
          ) : (
            <span />
          )}
          <FlowCircleButton icon="close" label={t('close')} onClick={onClose} />
        </div>

        {stepIndex >= 0 && (
          <div className="shrink-0 px-6 pt-3 md:px-8">
            <FlowProgress
              current={stepIndex + 1}
              total={ONBOARDING_STEPS.length}
              label={t('progress', { current: stepIndex + 1, total: ONBOARDING_STEPS.length })}
            />
          </div>
        )}

        <div
          key={step}
          className={cn(
            'flex min-h-0 flex-1 flex-col',
            direction > 0
              ? 'animate-[kt-enter-fwd_0.4s_cubic-bezier(0.16,1,0.3,1)_both]'
              : 'animate-[kt-enter-back_0.4s_cubic-bezier(0.16,1,0.3,1)_both]',
          )}
        >
          {step === 'type' && (
            <TypeStep
              selected={answers.eventType}
              onSelect={(eventType) => setAnswers((a) => ({ ...a, eventType }))}
              onNext={commitType}
            />
          )}
          {step === 'names' && answers.eventType && (
            <NamesStep eventType={answers.eventType} initial={answers.names} onNext={commitNames} />
          )}
          {step === 'date' && (
            <DateStep
              value={answers.eventDate}
              onPick={(eventDate) => setAnswers((a) => ({ ...a, eventDate }))}
              onNext={commitDate}
              onSkip={commitNoDate}
            />
          )}
          {step === 'venue' && <VenueStep initial={answers.location} onNext={commitVenue} />}
          {step === 'payoff' && (
            <PayoffStep
              title={title}
              eventDate={answers.eventDate}
              venue={answers.location?.name}
              onEnter={enterWorkspace}
              pending={isPublishing}
              error={publishError}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * A step's body and its actions, pinned under it. The body scrolls unless the
 * step says otherwise: the payoff's confetti flies past its edges, and in a
 * scroll container that overflow turns into a scrollbar.
 */
function StepLayout({
  children,
  actions,
  scroll = true,
}: {
  children: ReactNode;
  actions: ReactNode;
  scroll?: boolean;
}) {
  return (
    <>
      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col gap-5 px-6 pt-[18px] pb-4 md:px-8',
          scroll ? 'overflow-y-auto' : 'overflow-hidden',
        )}
      >
        {children}
      </div>
      <div className="flex shrink-0 flex-col items-stretch gap-1.5 bg-[linear-gradient(to_top,var(--background)_70%,transparent)] px-5 pt-5 pb-7 md:px-8 md:pb-8">
        {actions}
      </div>
    </>
  );
}

/**
 * Drawn to Tabler's grid so they sit beside the app's other icons: 24x24,
 * 2px round stroke, no fill, coloured by currentColor.
 */
const TYPE_ICONS: Record<EventTypeKey, ReactNode> = {
  wedding: (
    <>
      <circle cx="9" cy="14.5" r="4.5" />
      <circle cx="15" cy="14.5" r="4.5" />
      <path d="M7 4h4l2 2.2l-4 3.8l-4 -3.8z" />
    </>
  ),
  henna: (
    <>
      <path d="M7.5 12v-6a1.5 1.5 0 0 1 3 0v-1.5a1.5 1.5 0 0 1 3 0v1.5a1.5 1.5 0 0 1 3 0v6l1.3 -1.8a1.5 1.5 0 0 1 2.5 1.6c0 4.7 -3.5 8.2 -8.3 8.2s-8.3 -3.5 -8.3 -8.2a1.5 1.5 0 0 1 2.5 -1.6z" />
      <path d="M10.5 6v3.5" />
      <path d="M13.5 6v3.5" />
      <circle cx="12" cy="15" r="1.5" />
    </>
  ),
  bar_mitzva: (
    <>
      <rect x="4" y="6" width="4" height="12" rx="2" />
      <rect x="16" y="6" width="4" height="12" rx="2" />
      <path d="M6 6v-3" />
      <path d="M6 18v3" />
      <path d="M18 6v-3" />
      <path d="M18 18v3" />
      <path d="M8 7h8" />
      <path d="M8 17h8" />
      <path d="M10.5 10h3" />
      <path d="M10.5 14h3" />
    </>
  ),
  bat_mitzva: (
    <>
      <path d="M5 18.5l-1.5 -8l4.5 3.5l4 -5.5l4 5.5l4.5 -3.5l-1.5 8c-4.7 -1.3 -9.3 -1.3 -14 0z" />
      <circle cx="12" cy="5" r=".5" />
      <circle cx="3.5" cy="7.5" r=".5" />
      <circle cx="20.5" cy="7.5" r=".5" />
    </>
  ),
};

function TypeStep({
  selected,
  onSelect,
  onNext,
}: {
  selected?: EventTypeKey;
  onSelect: (eventType: EventTypeKey) => void;
  onNext: () => void;
}) {
  const t = useTranslations('onboarding');

  return (
    <StepLayout
      actions={
        <FlowPill disabled={!selected} onClick={onNext}>
          {t('next')}
        </FlowPill>
      }
    >
      <FlowHeading title={t('type.title')} subtitle={t('type.subtitle')} />
      <div role="group" aria-label={t('type.groupLabel')} className="grid grid-cols-2 gap-3">
        {ONBOARDING_EVENT_TYPES.map((key) => {
          const isSelected = selected === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(key)}
              className={cn(
                'flex h-[104px] cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[20px] transition-[border-color,background-color]',
                isSelected
                  ? 'border-2 border-primary-strong bg-[var(--kt-brand-soft)]'
                  : 'border-[1.5px] border-[var(--kt-border)] bg-[var(--kt-card)] shadow-[var(--kt-card-shadow)] hover:border-[var(--kt-border-strong)]',
              )}
            >
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-[14px]',
                  isSelected
                    ? 'bg-[var(--kt-brand)] text-primary-foreground'
                    : 'bg-[var(--kt-icon-soft)] text-[var(--kt-brand-text)]',
                )}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {TYPE_ICONS[key]}
                </svg>
              </span>
              <span className="text-base font-bold text-[var(--kt-ink)]">
                {t(`type.options.${key}`)}
              </span>
            </button>
          );
        })}
      </div>
    </StepLayout>
  );
}

/**
 * Wedding and henna ask for two names, the mitzvas for one, and the copy never
 * says "couple" on the single-name path. A bat mitzva takes the feminine copy.
 */
function NamesStep({
  eventType,
  initial,
  onNext,
}: {
  eventType: EventTypeKey;
  initial: EventHostNames;
  onNext: (names: EventHostNames) => void;
}) {
  const t = useTranslations('onboarding');
  const couple = isCoupleEvent(eventType);
  const female = eventType === 'bat_mitzva';
  const [first, setFirst] = useState(couple ? (initial.brideName ?? '') : (initial.childName ?? ''));
  const [second, setSecond] = useState(initial.groomName ?? '');
  const [showError, setShowError] = useState(false);

  const missingFirst = !first.trim();
  const missingSecond = couple && !second.trim();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (missingFirst || missingSecond) {
      setShowError(true);
      return;
    }
    onNext(
      couple
        ? { brideName: first.trim(), groomName: second.trim() }
        : { childName: first.trim() },
    );
  };

  const singleLabel = female ? t('names.celebrantLabelFemale') : t('names.celebrantLabelMale');

  return (
    <form onSubmit={submit} className="contents" noValidate>
      <StepLayout actions={<FlowPill type="submit">{t('next')}</FlowPill>}>
        <FlowHeading
          title={
            couple
              ? t('names.titleCouple')
              : female
                ? t('names.titleSingleFemale')
                : t('names.titleSingleMale')
          }
          subtitle={t('names.subtitle')}
        />
        <div className="flex flex-col gap-3.5">
          <FlowField
            id="name-first"
            label={couple ? t('names.brideLabel') : singleLabel}
            value={first}
            onChange={(e) => {
              setShowError(false);
              setFirst(e.target.value);
            }}
            invalid={showError && missingFirst}
            autoComplete="off"
            autoFocus
          />
          {couple && (
            <FlowField
              id="name-second"
              label={t('names.groomLabel')}
              value={second}
              onChange={(e) => {
                setShowError(false);
                setSecond(e.target.value);
              }}
              invalid={showError && missingSecond}
              autoComplete="off"
            />
          )}
          {showError && <FlowError>{t('names.error')}</FlowError>}
        </div>
      </StepLayout>
    </form>
  );
}

/** "We don't have a date yet" is an answer, not a skip - the copy keeps it so. */
function DateStep({
  value,
  onPick,
  onNext,
  onSkip,
}: {
  value: string | null;
  onPick: (isoDate: string) => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  const t = useTranslations('onboarding');
  const locale = useLocale();

  return (
    <StepLayout
      actions={
        <>
          <FlowPill disabled={!value} onClick={onNext}>
            {t('next')}
          </FlowPill>
          <FlowSkip onClick={onSkip}>{t('date.skip')}</FlowSkip>
        </>
      }
    >
      <FlowHeading title={t('date.title')} subtitle={t('date.subtitle')} />
      <div className="flex flex-col gap-3">
        <SheetCalendar value={value} onPick={onPick} />
        {value && (
          <p className="text-center text-sm text-[var(--kt-ink-muted)]">
            {formatLongDate(value, locale)}
          </p>
        )}
      </div>
    </StepLayout>
  );
}

/** The venue, through the Places search. Optional: "not booked yet" is an answer. */
function VenueStep({
  initial,
  onNext,
}: {
  initial?: Location;
  onNext: (location: Location | undefined) => void;
}) {
  const t = useTranslations('onboarding');
  const [value, setValue] = useState(initial?.name ?? '');
  // Held alongside the text so "Next" commits what was typed, including free
  // text that never matched a suggestion and so carries no coordinates.
  const [location, setLocation] = useState<Location | undefined>(initial);

  return (
    <StepLayout
      actions={
        <>
          <FlowPill
            disabled={!value.trim()}
            onClick={() => onNext(location ?? { name: value.trim() })}
          >
            {t('next')}
          </FlowPill>
          <FlowSkip onClick={() => onNext(undefined)}>{t('venue.skip')}</FlowSkip>
        </>
      }
    >
      <FlowHeading
        title={t('venue.title')}
        subtitle={
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-[var(--kt-brand-text)]" aria-hidden />
            {t('venue.subtitle')}
          </span>
        }
      />
      <LocationInput
        variant="flow"
        value={value}
        placeholder={t('venue.placeholder')}
        // The Places input is an app design-system component, already the
        // flow fields' size; this only gives it their colours. The `!`
        // overrides beat its own important defaults; `[&_input]` reaches the
        // inner control.
        inputClassName={cn(
          FLOW_FIELD,
          '!border-[var(--kt-border-strong)] !bg-[var(--kt-field)] shadow-none',
          '[&_input]:text-[var(--kt-ink)] [&_input]:placeholder:text-[var(--kt-ink-ghost)]',
          'has-[[data-slot=input-group-control]:focus-visible]:!border-primary-strong',
          'has-[[data-slot=input-group-control]:focus-visible]:shadow-[0_0_0_3px_var(--kt-brand-ring)]',
        )}
        onChange={(name, _placeId, coords) => {
          setValue(name);
          setLocation(name ? { name, coords } : undefined);
        }}
      />
    </StepLayout>
  );
}

const CONFETTI_COLORS = ['var(--kt-brand)', '#7F5AF0', '#F3C4EE', '#A78BFA'];

/** Fixed pieces, so the burst is the same on every render and in SSR. */
const CONFETTI = Array.from({ length: 26 }, (_, i) => {
  const angle = (i / 26) * Math.PI * 2;
  const reach = 90 + ((i * 37) % 70);
  return {
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    w: [6, 8, 10][i % 3],
    h: [6, 10, 14][(i * 2) % 3],
    round: i % 4 === 0,
    dx: Math.round(Math.cos(angle) * reach),
    dy: Math.round(Math.sin(angle) * reach * 0.7 + 60),
    spin: (i * 73) % 360,
    delay: (i % 6) * 0.04,
  };
});

function PayoffStep({
  title,
  eventDate,
  venue,
  onEnter,
  pending,
  error,
}: {
  title: string;
  eventDate: string | null;
  venue?: string;
  onEnter: () => void;
  pending: boolean;
  error: string | null;
}) {
  const t = useTranslations('onboarding.payoff');
  const locale = useLocale();
  const when = eventDate ? formatLongDate(eventDate, locale) : t('noDate');

  return (
    <StepLayout
      scroll={false}
      actions={
        <>
          {error && (
            <div className="pb-2 text-center">
              <FlowError>{error}</FlowError>
            </div>
          )}
          <FlowPill onClick={onEnter} pending={pending}>
            {pending ? t('entering') : t('cta')}
          </FlowPill>
        </>
      }
    >
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 py-6">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/3">
          {CONFETTI.map((piece, i) => (
            <span
              key={i}
              className="absolute start-1/2 top-0 animate-[kt-confetti_1.4s_cubic-bezier(0.16,1,0.3,1)_both]"
              style={
                {
                  width: piece.w,
                  height: piece.h,
                  background: piece.color,
                  borderRadius: piece.round ? 999 : 2,
                  animationDelay: `${piece.delay}s`,
                  '--kt-dx': `${piece.dx}px`,
                  '--kt-dy': `${piece.dy}px`,
                  '--kt-spin': `${piece.spin}deg`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <FlowHeading
          center
          title={title}
          subtitle={t('subtitle')}
          className="animate-[kt-fade-up_0.5s_cubic-bezier(0.16,1,0.3,1)_0.2s_both]"
        />
        <span className="inline-flex max-w-full animate-[kt-fade-up_0.5s_cubic-bezier(0.16,1,0.3,1)_0.35s_both] items-center gap-2 rounded-full border border-[var(--kt-border)] bg-[var(--kt-card)] px-4 py-2.5 text-sm font-semibold text-[var(--kt-ink-muted)]">
          <CalendarDays className="size-4 shrink-0 text-[var(--kt-brand-text)]" aria-hidden />
          <span className="truncate">{venue ? `${when} · ${venue}` : when}</span>
        </span>
      </div>
    </StepLayout>
  );
}

/** "Thursday, 13 May 2027", for a calendar day with no timezone in it. */
function formatLongDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate.slice(0, 10)}T00:00:00Z`));
}
