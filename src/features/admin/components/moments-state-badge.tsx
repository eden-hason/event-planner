import type { MomentsVideoState } from '../types';
import { MOMENTS_STATE_LABELS } from '../utils/moments-videos';
import { cn } from '@/lib/utils';

const STATE_CLASSES: Record<MomentsVideoState, string> = {
  'in-progress': 'bg-warning-tint text-warning-strong',
  ready: 'bg-success/10 text-success',
  off: 'bg-muted text-muted-foreground',
};

export function MomentsStateBadge({ state }: { state: MomentsVideoState }) {
  return (
    <span
      className={cn(
        'inline-block shrink-0 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium whitespace-nowrap',
        STATE_CLASSES[state],
      )}
    >
      {MOMENTS_STATE_LABELS[state]}
    </span>
  );
}
