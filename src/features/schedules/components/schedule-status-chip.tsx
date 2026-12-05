'use client';

import { useTranslations } from 'next-intl';
import {
  IconCalendarPlus,
  IconCheck,
  IconClock,
  IconLock,
  type IconProps,
} from '@tabler/icons-react';

import { cn } from '@/lib/utils';
import type { OutreachItemStatus } from '../types';

type ChipIcon = React.ComponentType<IconProps>;

/**
 * The readings a Schedule has on the timeline.
 *
 * 'locked' and 'cancelled' are deliberately different chips over what is,
 * underneath, the same inert row: "off" is a decision the organiser made and
 * can reverse, "locked" is one they have not been offered. Collapsing them
 * would make a plan they turned off look identical to one they cannot reach.
 *
 * 'expired' shares the muted treatment with 'cancelled' because the outcome for
 * the guest is the same - no message - and keeps its own label because the
 * reason is not (ADR 0015).
 *
 * 'undated' is the one reading that asks the Owner for something: nothing goes
 * out until they pick a Due Time (ADR 0029). It takes the primary tone rather
 * than 'pending''s, which promises a send that is not coming.
 *
 * A call round's 'in_progress' and 'completed' land here too: the distinction
 * that matters in a list is done / in flight / abandoned, not which engine
 * produced it. They carry no icon - a round being worked shows a pulsing dot
 * instead, and a finished one has nothing to add to its label.
 */
export const STATUS_TONE: Record<OutreachItemStatus, string> = {
  sent: 'bg-success/10 text-success',
  completed: 'bg-success/10 text-success',
  pending: 'bg-violet-tint text-violet-strong',
  in_progress: 'bg-info-tint text-info-strong',
  locked: 'bg-warning-tint text-warning-ink',
  undated: 'bg-primary/10 text-primary-strong',
  cancelled: 'bg-muted text-muted-foreground',
  expired: 'bg-muted text-muted-foreground',
};

const ICON: Partial<Record<OutreachItemStatus, ChipIcon>> = {
  sent: IconCheck,
  pending: IconClock,
  locked: IconLock,
  undated: IconCalendarPlus,
};

const LABEL_KEY: Record<OutreachItemStatus, string> = {
  sent: 'sent',
  completed: 'completed',
  pending: 'pending',
  in_progress: 'inProgress',
  locked: 'locked',
  undated: 'undated',
  cancelled: 'cancelled',
  expired: 'expired',
};

/**
 * `sm` is the timeline card's chip: a little icon and the label. `md` is the
 * one in a Schedule's header, where the title already says what the Schedule is
 * and the chip only has to say how it stands - a touch larger, no icon.
 */
const SIZE = {
  sm: 'px-2 py-[3px] text-[11px]',
  md: 'px-[9px] py-1 text-[11.5px]',
} as const;

export function ScheduleStatusChip({
  status,
  size = 'sm',
  className,
}: {
  status: OutreachItemStatus;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const t = useTranslations('schedules.status.label');
  const Icon = size === 'sm' ? ICON[status] : undefined;
  // A round being worked is the one state that is still moving, so it says so.
  const live = status === 'in_progress';

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full font-bold whitespace-nowrap',
        SIZE[size],
        STATUS_TONE[status],
        className,
      )}
    >
      {live && <span aria-hidden className="size-1.5 shrink-0 animate-pulse rounded-full bg-current" />}
      {Icon && <Icon className="size-[11px] shrink-0" stroke={2.2} />}
      {t(LABEL_KEY[status] as 'sent')}
    </span>
  );
}
