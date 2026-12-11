'use client';

import { useMemo, useOptimistic, useState, useTransition } from 'react';
import { Surface } from './band';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Search, Info, Minus, Plus, Bus, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  recordCallOutcome,
  saveCallNote,
  saveCallTransportation,
} from '@/features/calls/actions/call-outcomes';
import {
  finishCallRound,
  reopenCallRound,
  deleteCallRound,
} from '@/features/calls/actions/call-rounds';
import { CALL_OUTCOMES, type CallOutcome } from '@/features/calls/types';
import type { RoundDetail, RoundGuestRow } from '@/features/admin/queries/call-round';
import { formatPhone } from '@/lib/phone';
// Deep import: a pure leaf module, and the events barrel carries Server Actions.
import { transportationWording } from '@/features/events/utils/transportation-question';
import { cn } from '@/lib/utils';
import { ADMIN_TIME_ZONE } from '@/lib/date-time';
import { rsvpPresentation } from '@/features/guests';
import { callOutcomePresentation } from '@/features/calls';
import { audienceCountLabel, countLabel, rsvpLabel } from '../utils/labels';

const OUTCOME_LABELS: Record<CallOutcome, string> = {
  no_answer: 'לא ענו',
  confirmed: 'אישרו',
  declined: 'לא מגיעים',
  not_connected: 'המספר לא מחובר',
  wrong_person: 'לא האדם הנכון',
};

/** Why a record left the worklist, and the marker on one that messages cannot reach (ADR 0061). */
const NUMBER_PROBLEM_LABELS: Record<NonNullable<RoundGuestRow['numberProblem']>, string> = {
  dead_number: 'המספר לא מחובר',
  wrong_person: 'המספר שייך למישהו אחר',
  unreachable_by_message: 'הודעות לא מגיעות',
};

/** The filter chips, and the label each one shows - the label is the identifier. */
const ALL = 'הכול';
const FILTERS = [
  ALL,
  'לא התקשרנו',
  OUTCOME_LABELS.no_answer,
  OUTCOME_LABELS.confirmed,
  OUTCOME_LABELS.declined,
  OUTCOME_LABELS.not_connected,
  OUTCOME_LABELS.wrong_person,
] as const;
type Filter = (typeof FILTERS)[number];

const FILTER_OUTCOME: Record<Exclude<Filter, typeof ALL>, CallOutcome | null> = {
  'לא התקשרנו': null,
  [OUTCOME_LABELS.no_answer]: 'no_answer',
  [OUTCOME_LABELS.confirmed]: 'confirmed',
  [OUTCOME_LABELS.declined]: 'declined',
  [OUTCOME_LABELS.not_connected]: 'not_connected',
  [OUTCOME_LABELS.wrong_person]: 'wrong_person',
};

/*
 * RSVP is a category, not a severity - it is the only colour on this page that
 * is not lateness or failure. The vocabulary itself comes from the Owner app's
 * RSVP presentation module, so the Back Office cannot drift from it. It used to
 * hand-roll emerald/amber/red here and claim to match the Owner app, which
 * spoke green/yellow at the time.
 */

/**
 * The outcome buttons borrow the same vocabulary, so a scan down the column
 * reads as results rather than a row of identical chips: a tint while the
 * button is an option, the solid fill once it is the recorded outcome. No
 * answer stays neutral - it is the absence of a result, not one of them. Will
 * update takes sky: the call was answered and produced something, just not a
 * decision.
 */
const OUTCOME_STYLES: Record<CallOutcome, { idle: string; active: string }> = {
  /*
   * No answer is the one outcome this page overrides: on the Owner's results
   * table it is a result among several and takes the pending hue, but here it
   * is the absence of a result, so it stays neutral.
   */
  no_answer: {
    idle: 'bg-card hover:bg-accent',
    active: 'border-primary-strong bg-primary text-primary-foreground',
  },
  confirmed: {
    idle: callOutcomePresentation('confirmed').chip,
    active: callOutcomePresentation('confirmed').filled,
  },
  declined: {
    idle: callOutcomePresentation('declined').chip,
    active: callOutcomePresentation('declined').filled,
  },
  /*
   * The number is wrong, not the Guest's answer (ADR 0061): the RSVP stays as it
   * is, and the Guest leaves later rounds until the Owner edits the number.
   */
  not_connected: {
    idle: callOutcomePresentation('not_connected').chip,
    active: callOutcomePresentation('not_connected').filled,
  },
  wrong_person: {
    idle: callOutcomePresentation('wrong_person').chip,
    active: callOutcomePresentation('wrong_person').filled,
  },
};

function Tally({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: number;
  /** Secondary line - e.g. the headcount behind a count of guest records */
  hint?: string;
  className: string;
}) {
  return (
    <div className="bg-muted/50 flex min-w-[104px] flex-1 flex-col gap-0.5 rounded-lg px-3 py-2">
      <span className={cn('text-[11.5px] font-medium', className)}>{label}</span>
      <span className="text-foreground text-lg font-semibold tabular-nums">{value}</span>
      {hint && <span className="text-muted-foreground text-[11px] tabular-nums">{hint}</span>}
    </div>
  );
}

/**
 * The outcome buttons plus, for Confirmed, a headcount popover.
 *
 * Confirmed does not commit on the first click: a record covers a whole family,
 * and the caller has just been told how many are actually coming. Clicking
 * Confirmed opens a popover seeded with the record's current number; nothing is
 * written until the operator presses the confirm button in it, so the real
 * party size lands in a single write. Every other outcome still commits
 * immediately - none of them carries a headcount.
 */
function OutcomeCell({
  guest,
  inProgress,
  onRecord,
}: {
  guest: RoundGuestRow;
  inProgress: boolean;
  onRecord: (outcome: CallOutcome | null, amount?: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(guest.amount);

  const confirmed = guest.outcome === 'confirmed';
  // No `pending` gate: writes are optimistic and run in the background, so the
  // operator can keep working down the list without waiting for each one.
  const disabled = !inProgress;

  function clickOtherOutcome(outcome: CallOutcome) {
    // Clicking the active outcome clears it - a misclick during a call is
    // common and should not need a different control to undo.
    onRecord(guest.outcome === outcome ? null : outcome);
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {CALL_OUTCOMES.map((outcome) => {
        if (outcome === 'confirmed') {
          return (
            <Popover
              key={outcome}
              open={open}
              onOpenChange={(next) => {
                if (next) setDraft(guest.amount); // reseed from the record each open
                setOpen(next);
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  disabled={disabled}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[12.5px] font-medium whitespace-nowrap disabled:opacity-60',
                    confirmed || open
                      ? OUTCOME_STYLES.confirmed.active
                      : OUTCOME_STYLES.confirmed.idle,
                  )}
                >
                  {OUTCOME_LABELS.confirmed}
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-3">
                <div className="flex flex-col gap-2.5">
                  <span className="text-[12px] font-medium">כמה אורחים מגיעים?</span>
                  <div className="flex items-center gap-2">
                    <div className="border-input flex items-center rounded-md border">
                      <button
                        type="button"
                        disabled={draft <= 1}
                        onClick={() => setDraft((n) => Math.max(1, n - 1))}
                        className="px-2 py-1.5 disabled:opacity-40"
                        aria-label="אורח אחד פחות"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-9 text-center text-[13px] font-semibold tabular-nums">
                        {draft}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraft((n) => n + 1)}
                        className="px-2 py-1.5"
                        aria-label="אורח אחד יותר"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      className={cn('h-8', callOutcomePresentation('confirmed').filled)}
                      disabled={disabled}
                      onClick={() => {
                        onRecord('confirmed', Math.max(1, draft));
                        setOpen(false);
                      }}
                    >
                      {confirmed ? 'עדכון' : 'אישור'}
                    </Button>
                  </div>
                  {confirmed && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onRecord(null);
                        setOpen(false);
                      }}
                      className="text-muted-foreground hover:text-foreground text-start text-[12px] disabled:opacity-60"
                    >
                      ניקוי התוצאה
                    </button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          );
        }

        // The two number outcomes share one button and its menu, so a row keeps
        // to one line. Rendered once, in the first one's place.
        if (outcome === 'wrong_person') return null;
        if (outcome === 'not_connected') {
          return (
            <WrongNumberButton
              key={outcome}
              outcome={guest.outcome}
              disabled={disabled}
              onPick={clickOtherOutcome}
            />
          );
        }

        return (
          <button
            key={outcome}
            type="button"
            disabled={disabled}
            onClick={() => clickOtherOutcome(outcome)}
            className={cn(
              'rounded-md border px-2 py-1 text-[12.5px] font-medium whitespace-nowrap disabled:opacity-60',
              guest.outcome === outcome
                ? OUTCOME_STYLES[outcome].active
                : OUTCOME_STYLES[outcome].idle,
            )}
          >
            {OUTCOME_LABELS[outcome]}
          </button>
        );
      })}
    </div>
  );
}

const WRONG_NUMBER_OUTCOMES = ['not_connected', 'wrong_person'] as const;
type WrongNumberOutcome = (typeof WRONG_NUMBER_OUTCOMES)[number];

/**
 * "מספר שגוי": the two outcomes that say the number is wrong rather than what
 * the Guest answered (ADR 0061). Once one is recorded the button shows which,
 * filled; picking it again in the menu clears it, as with every outcome.
 */
function WrongNumberButton({
  outcome,
  disabled,
  onPick,
}: {
  outcome: CallOutcome | null;
  disabled: boolean;
  onPick: (outcome: WrongNumberOutcome) => void;
}) {
  const [open, setOpen] = useState(false);
  const picked = WRONG_NUMBER_OUTCOMES.find((value) => value === outcome) ?? null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[12.5px] font-medium whitespace-nowrap disabled:opacity-60',
            picked || open ? OUTCOME_STYLES.not_connected.active : OUTCOME_STYLES.not_connected.idle,
          )}
        >
          {picked ? OUTCOME_LABELS[picked] : 'מספר שגוי'}
          <ChevronDown className="size-3.5 opacity-70" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-auto flex-col gap-1 p-1.5">
        {WRONG_NUMBER_OUTCOMES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              onPick(value);
              setOpen(false);
            }}
            className={cn(
              'rounded-md px-2.5 py-1.5 text-start text-[13px] font-medium whitespace-nowrap',
              picked === value ? OUTCOME_STYLES[value].active : 'hover:bg-accent',
            )}
          >
            {OUTCOME_LABELS[value]}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The Transportation Question, asked on the call: yes or no, and clicking the
 * active answer clears it back to unanswered, as an outcome does. It belongs
 * to a confirmed record only, so until the record is confirmed there is
 * nothing to ask and the cell says so rather than offering buttons.
 */
function TransportationCell({
  guest,
  inProgress,
  onSave,
}: {
  guest: RoundGuestRow;
  inProgress: boolean;
  onSave: (value: boolean | null) => void;
}) {
  if (guest.currentRsvpStatus !== 'confirmed') {
    return <span className="text-muted-foreground text-[12px]">אחרי אישור הגעה</span>;
  }

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label="צריכים הסעה">
      {([true, false] as const).map((option) => {
        const active = guest.needsTransportation === option;
        return (
          <button
            key={String(option)}
            type="button"
            disabled={!inProgress}
            aria-pressed={active}
            onClick={() => onSave(active ? null : option)}
            className={cn(
              'rounded-md border px-2 py-1 text-[12.5px] font-medium whitespace-nowrap disabled:opacity-60',
              active ? 'border-primary-strong bg-primary text-primary-foreground' : 'bg-card hover:bg-accent',
            )}
          >
            {option ? 'כן' : 'לא'}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Records left out of the worklist because a call already proved the number dead
 * or someone else's (ADR 0061). Collapsed: there is nothing to do with them here -
 * the Owner edits the number, and the record comes back on its own.
 */
/**
 * Records out of the worklist, folded away: skipped for a proved-wrong number
 * (ADR 0061), or answered on their own before the round called them (ADR 0062).
 */
function SetAsideRecords({
  title,
  caption,
  rows,
}: {
  title: string;
  caption: string;
  rows: RoundGuestRow[];
}) {
  return (
    <details className="group bg-card rounded-lg border">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-[13px] font-medium">
        <ChevronDown className="text-muted-foreground size-3.5 transition-transform group-open:rotate-180" />
        {title}: <span className="tabular-nums">{rows.length}</span>
        <span className="text-muted-foreground text-[12px] font-normal">{caption}</span>
      </summary>
      <ul className="border-t">
        {rows.map((row) => (
          <li
            key={row.guestId}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-3 py-2 text-[13px] last:border-b-0"
          >
            <span className="font-medium">{row.name}</span>
            <span dir="ltr" className="text-muted-foreground font-mono text-[12.5px] tabular-nums">
              {row.phone ? formatPhone(row.phone) : 'אין מספר טלפון'}
            </span>
            {row.numberProblem && (
              <span className="bg-warning-tint text-warning-strong inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-bold">
                {NUMBER_PROBLEM_LABELS[row.numberProblem]}
              </span>
            )}
            {row.currentRsvpStatus !== 'pending' && (
              <span className="text-muted-foreground text-[12px]">{rsvpLabel(row.currentRsvpStatus)}</span>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function CallingSurface({ round }: { round: RoundDetail }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Saving a note runs on its own transition so it never disables the outcome
  // buttons. Otherwise clicking a status right after typing a note blurs the
  // input, that blur starts a transition, the button disables mid-click, and
  // the status change is swallowed - the operator has to click it twice.
  const [, startNoteTransition] = useTransition();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<Filter>(ALL);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const inProgress = round.completedAt === null;
  const askTransportation = round.askTransportation;

  // Optimistic overlay on the server-fetched rows. Each mutation patches the
  // matching guest immediately; the Server Action then runs in the background
  // and its `revalidatePath` re-renders this route with the real state, which
  // reconciles the overlay away. A failed action never revalidates, so the
  // overlay falls back to the unchanged server row - the edit visibly rolls
  // back - and we surface the error as a toast. No `router.refresh()`.
  const [guests, patchGuest] = useOptimistic(
    round.guests,
    (rows: RoundGuestRow[], patch: { guestId: string; changes: Partial<RoundGuestRow> }) =>
      rows.map((row) =>
        row.guestId === patch.guestId ? { ...row, ...patch.changes } : row,
      ),
  );

  const called = guests.filter((guest) => guest.outcome !== null).length;
  const total = guests.length;
  const tally = guests.reduce(
    (counts, guest) => {
      if (guest.outcome) counts[guest.outcome] += 1;
      if (guest.outcome === 'confirmed') counts.confirmedGuests += guest.amount;
      if (guest.currentRsvpStatus === 'confirmed' && guest.needsTransportation === true) {
        counts.transport += 1;
        counts.transportGuests += guest.amount;
      }
      return counts;
    },
    {
      confirmed: 0,
      declined: 0,
      no_answer: 0,
      not_connected: 0,
      wrong_person: 0,
      confirmedGuests: 0,
      transport: 0,
      transportGuests: 0,
    },
  );

  const visible = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return guests.filter((guest) => {
      if (filter !== ALL && guest.outcome !== FILTER_OUTCOME[filter]) return false;
      if (!needle) return true;
      return (
        guest.name.toLowerCase().includes(needle) || (guest.phone ?? '').includes(needle)
      );
    });
  }, [guests, term, filter]);

  function recordOutcome(guest: RoundGuestRow, outcome: CallOutcome | null, amount?: number) {
    startTransition(async () => {
      // Mirror what the action writes: confirm/decline also move the RSVP, and
      // a confirm with a headcount updates the record's amount. Clearing an
      // outcome deliberately leaves the RSVP where it was.
      const changes: Partial<RoundGuestRow> = { outcome };
      if (outcome === 'confirmed') {
        changes.currentRsvpStatus = 'confirmed';
        if (amount !== undefined) changes.amount = Math.max(1, amount);
      } else if (outcome === 'declined') {
        changes.currentRsvpStatus = 'declined';
        changes.needsTransportation = null;
      }
      patchGuest({ guestId: guest.guestId, changes });

      const result = await recordCallOutcome({
        roundId: round.id,
        guestId: guest.guestId,
        eventId: round.eventId,
        outcome,
        amount,
      });
      if (!result.success) toast.error(result.message);
    });
  }

  function saveTransportation(guest: RoundGuestRow, value: boolean | null) {
    startTransition(async () => {
      patchGuest({ guestId: guest.guestId, changes: { needsTransportation: value } });

      const result = await saveCallTransportation({
        roundId: round.id,
        guestId: guest.guestId,
        eventId: round.eventId,
        needsTransportation: value,
      });
      if (!result.success) toast.error(result.message);
    });
  }

  function commitNote(guest: RoundGuestRow) {
    const draft = notes[guest.guestId];
    if (draft === undefined || draft === (guest.notes ?? '')) return;

    startNoteTransition(async () => {
      patchGuest({ guestId: guest.guestId, changes: { notes: draft.trim() || null } });

      const result = await saveCallNote({
        roundId: round.id,
        guestId: guest.guestId,
        eventId: round.eventId,
        notes: draft,
      });
      if (!result.success) toast.error(result.message);
    });
  }

  function roundAction(fn: () => Promise<{ success: boolean; message: string }>, back = false) {
    startTransition(async () => {
      const result = await fn();
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      if (back) router.push(`/admin/events/${round.eventId}`);
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight">{round.title}</h1>
            <span
              className={cn(
                'rounded-full border px-2 py-px text-[11px] font-semibold tracking-[0.04em] uppercase',
                inProgress ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {inProgress ? 'בתהליך' : 'הושלם'}
            </span>
          </div>
          <p className="text-muted-foreground text-[13px]">
            {audienceCountLabel(round.targetStatus, total)}
            {inProgress && ', רשומות חדשות בקהל היעד מצטרפות עד שהסבב מסתיים'}. התחיל
            ב-{new Date(round.startedAt).toLocaleString('he-IL', {
              timeZone: ADMIN_TIME_ZONE,
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          {inProgress ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => roundAction(() => deleteCallRound(round.id), true)}
              >
                מחיקת הסבב
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={pending}
                onClick={() => roundAction(() => finishCallRound(round.id))}
              >
                סיום הסבב
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => roundAction(() => reopenCallRound(round.id))}
            >
              פתיחה מחדש של הסבב
            </Button>
          )}
        </div>
      </div>

      {/* Progress without pressure: 40 of 120 is a fact, not a shortfall. */}
      <p className="text-muted-foreground text-[13px]">
        התקשרנו ל-<span className="text-foreground font-semibold tabular-nums">{called}</span> מתוך{' '}
        <span className="tabular-nums">{total}</span>
      </p>

      {/*
       * What the round produced, in the Owner app's own three categories, so a
       * finished round reads as results rather than a frozen worklist. Held
       * back until the first outcome lands - three zeros say nothing.
       */}
      {called > 0 && (
        <div className="flex flex-wrap gap-2">
          <Tally
            label={OUTCOME_LABELS.confirmed}
            value={tally.confirmed}
            hint={countLabel(tally.confirmedGuests, 'אורח אחד', 'אורחים')}
            className={callOutcomePresentation('confirmed').text}
          />
          <Tally
            label={OUTCOME_LABELS.declined}
            value={tally.declined}
            className={callOutcomePresentation('declined').text}
          />
          <Tally
            label={OUTCOME_LABELS.no_answer}
            value={tally.no_answer}
            className={callOutcomePresentation('no_answer').text}
          />
          {tally.not_connected + tally.wrong_person > 0 && (
            <Tally
              label="מספר שגוי"
              value={tally.not_connected + tally.wrong_person}
              hint={`${tally.not_connected} לא מחוברים, ${tally.wrong_person} לא האדם הנכון`}
              className={callOutcomePresentation('not_connected').text}
            />
          )}
          <Tally label="לא התקשרנו" value={total - called} className="text-muted-foreground" />
          {askTransportation && (
            <Tally
              label="צריכים הסעה"
              value={tally.transport}
              hint={countLabel(tally.transportGuests, 'אורח אחד', 'אורחים')}
              className="text-foreground"
            />
          )}
        </div>
      )}

      {askTransportation && (
        // The question as the Guest reads it, so the Operator asks it the same
        // way - an Owner's wording often carries the pickup point and time.
        <p className="bg-card flex items-start gap-2 rounded-md border px-3 py-2 text-[13px]">
          <Bus className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />
          <span>
            <span className="text-muted-foreground">שאלת ההסעה: </span>
            <span className="whitespace-pre-line">
              {transportationWording(round.transportationWording, 'chat')}
            </span>
          </span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="border-input bg-card flex w-full max-w-[280px] items-center gap-2 rounded-md border px-2.5 py-1.5">
          <Search className="text-muted-foreground size-[15px] shrink-0" />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="חיפוש בסבב"
            className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-base outline-none md:text-[13.5px]"
          />
        </div>
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setFilter(option)}
            className={cn(
              'rounded-md border px-2.5 py-1 text-[12.5px] font-medium',
              filter === option ? 'border-primary-strong bg-primary text-primary-foreground' : 'bg-card hover:bg-accent',
            )}
          >
            {option}
          </button>
        ))}
      </div>

      <Surface className="overflow-x-auto">
        <table
          className={cn(
            'w-full border-collapse text-[13px]',
            askTransportation ? 'min-w-[1020px]' : 'min-w-[880px]',
          )}
        >
          <thead>
            <tr className="text-muted-foreground border-b text-start text-[11.5px] font-semibold tracking-[0.06em] uppercase">
              <th className="px-3 py-2 font-semibold">רשומת אורח</th>
              <th className="w-[150px] px-3 py-2 font-semibold">טלפון</th>
              <th className="w-[110px] px-3 py-2 font-semibold">סטטוס עכשיו</th>
              <th className="w-[400px] px-3 py-2 font-semibold">תוצאת השיחה</th>
              {askTransportation && (
                <th className="w-[140px] px-3 py-2 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Bus className="size-3.5" aria-hidden />
                    הסעה
                  </span>
                </th>
              )}
              <th className="px-3 py-2 font-semibold">הערה, גלויה למארחים</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((guest) => (
              <tr key={guest.guestId} className="border-b last:border-b-0 align-middle">
                <td className="px-3 py-2">
                  <span className="font-medium">{guest.name}</span>{' '}
                  <span
                    dir="ltr"
                    className="text-muted-foreground inline-block text-[12px] tabular-nums"
                  >
                    (x{guest.amount})
                  </span>
                  {guest.numberProblem === 'unreachable_by_message' && (
                    // Listed first for this: messages do not reach the number, so a call is the way.
                    <span className="bg-warning-tint text-warning-strong ms-1.5 inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-bold whitespace-nowrap">
                      {NUMBER_PROBLEM_LABELS.unreachable_by_message}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 font-mono text-[12.5px] tabular-nums">
                  {guest.phone ? (
                    formatPhone(guest.phone)
                  ) : (
                    <span className="text-muted-foreground font-sans">אין מספר טלפון</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={cn(
                      'rounded-full border px-2 py-px text-[11.5px] font-medium capitalize',
                      rsvpPresentation(guest.currentRsvpStatus).outline,
                    )}
                  >
                    {rsvpLabel(guest.currentRsvpStatus)}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <OutcomeCell
                    guest={guest}
                    inProgress={inProgress}
                    onRecord={(outcome, amount) => recordOutcome(guest, outcome, amount)}
                  />
                </td>
                {askTransportation && (
                  <td className="px-3 py-2">
                    <TransportationCell
                      guest={guest}
                      inProgress={inProgress}
                      onSave={(value) => saveTransportation(guest, value)}
                    />
                  </td>
                )}
                <td className="px-3 py-2">
                  <Input
                    defaultValue={guest.notes ?? ''}
                    disabled={!inProgress}
                    onChange={(event) =>
                      setNotes((current) => ({ ...current, [guest.guestId]: event.target.value }))
                    }
                    onBlur={() => commitNote(guest)}
                    placeholder="מה בעלי האירוע צריכים לדעת"
                    className="h-8 text-[13px]"
                  />
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={askTransportation ? 6 : 5} className="text-muted-foreground px-3 py-8 text-center text-[13px]">
                  אין רשומות שמתאימות לסינון
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Surface>

      {round.answeredOnOwn.length > 0 && (
        <SetAsideRecords
          title="ענו בעצמם"
          caption="ענו לפני שהגענו אליהם, אין צורך להתקשר"
          rows={round.answeredOnOwn}
        />
      )}

      {round.skipped.length > 0 && (
        <SetAsideRecords
          title="דולגו"
          caption="מספר לא מחובר או של מישהו אחר - חוזרים לסבב כשבעלי האירוע מעדכנים מספר"
          rows={round.skipped}
        />
      )}

      <p className="text-muted-foreground flex items-start gap-2 text-[12.5px]">
        <Info className="mt-px size-3.5 shrink-0" />
        <span>
          ההערות גלויות לבעלי האירוע באפליקציה. &quot;סטטוס עכשיו&quot; הוא מה שרשום ברשומת האורח היום,
          והתוצאה היא מה שקרה בשיחה
          {askTransportation &&
            '. האירוע שואל על הסעה, ותשובה שמסמנים כאן נשמרת ברשומת האורח כמו תשובה שהאורח נתן בעצמו'}
          . &quot;המספר לא מחובר&quot; ו&quot;לא האדם הנכון&quot; לא משנים את אישור ההגעה, והרשומה
          יוצאת מסבבים הבאים עד שבעלי האירוע יעדכנו את המספר
        </span>
      </p>
    </div>
  );
}
