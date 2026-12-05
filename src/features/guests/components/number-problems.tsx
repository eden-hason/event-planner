'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { IconPhoneX, IconMessageOff, IconUserQuestion, type Icon } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import type { NumberProblem } from '../types';

/**
 * Number Problems on the guest list (ADR 0061): what a call or the sends proved
 * about each record's current number. Worked out on the server by
 * `public.event_number_problems` and handed down once, so a row, the `?issue=numbers`
 * scope and the drawer read the same answer without a prop through every layer.
 */
const NumberProblemsContext = createContext<ReadonlyMap<string, NumberProblem>>(new Map());

export function NumberProblemsProvider({
  problems,
  children,
}: {
  problems: Record<string, NumberProblem>;
  children: ReactNode;
}) {
  const map = useMemo(() => new Map(Object.entries(problems)), [problems]);
  return <NumberProblemsContext.Provider value={map}>{children}</NumberProblemsContext.Provider>;
}

export function useNumberProblems(): ReadonlyMap<string, NumberProblem> {
  return useContext(NumberProblemsContext);
}

const ICON: Record<NumberProblem, Icon> = {
  dead_number: IconPhoneX,
  wrong_person: IconUserQuestion,
  unreachable_by_message: IconMessageOff,
};

/**
 * The tag on a row whose number has a Number Problem. Sized like the
 * outside-the-package tag: the list is virtualized, so a row never grows a line.
 */
export function NumberProblemTag({ guestId, size = 'sm' }: { guestId: string; size?: 'sm' | 'md' }) {
  const t = useTranslations('guests.numberProblem');
  const problem = useNumberProblems().get(guestId);
  if (!problem) return null;

  return (
    <span
      className={cn(
        'bg-warning-tint text-warning-strong inline-flex shrink-0 items-center rounded-md font-bold whitespace-nowrap',
        size === 'sm' ? 'h-[18px] px-1.5 text-[11px]' : 'h-5 px-[7px] text-[11.5px]',
      )}
    >
      {t(`tag.${problem}`)}
    </span>
  );
}

/**
 * The drawer's line for a record with a Number Problem: what was found, and what
 * to do. Editing the number, even saving the same one again, is the only way out
 * (ADR 0061), so in the Communication tab it offers the way to the phone field.
 */
export function NumberProblemNotice({
  guestId,
  onEditNumber,
}: {
  guestId: string;
  /** Shown as a link where the phone field is not on screen */
  onEditNumber?: () => void;
}) {
  const t = useTranslations('guests.numberProblem');
  const problem = useNumberProblems().get(guestId);
  if (!problem) return null;
  const Glyph = ICON[problem];

  return (
    <div className="bg-warning-tint text-warning-strong flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-[13.5px] font-semibold">
      <Glyph size={17} stroke={2} className="shrink-0" />
      <span className="min-w-0 flex-1 text-pretty">{t(`notice.${problem}`)}</span>
      {onEditNumber && (
        <button
          type="button"
          onClick={onEditNumber}
          className="font-bold whitespace-nowrap underline underline-offset-[3px]"
        >
          {t('editNumber')}
        </button>
      )}
    </div>
  );
}
