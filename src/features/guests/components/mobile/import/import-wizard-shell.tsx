'use client';

import { ChevronLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ImportWizardShellProps {
  /** Names the source: a file, or WhatsApp. */
  title: string;
  /** 0-indexed into `stepLabels`. */
  stepIndex: number;
  /** One per progress segment - the flow owns them, since they depend on the source. */
  stepLabels: string[];
  onBack: () => void;
  children: React.ReactNode;
}

/**
 * The takeover chrome shared by every step of the mobile import wizard: a
 * back arrow, the step title, a segmented progress bar, and a scrolling body
 * with an optional sticky footer. Mirrors the shell `PageCard` renders for
 * every other page, but this route opts out of that chrome entirely (see
 * `isGuestImportRoute`) because the flow needs the whole viewport and its own
 * back semantics across four steps, not a page inside the app shell.
 */
export function ImportWizardShell({
  title,
  stepIndex,
  stepLabels,
  onBack,
  children,
}: ImportWizardShellProps) {
  const tMobile = useTranslations('guests.import.mobile.header');

  return (
    <div className="bg-background flex h-full min-h-0 flex-col">
      <div className="bg-card flex shrink-0 flex-col gap-3 border-b px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label={tMobile('back')}
            className="bg-muted text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg"
          >
            <ChevronLeft className="size-[18px] rtl:rotate-180" />
          </button>
          <span className="flex-1 truncate text-lg font-bold">{title}</span>
          <span className="text-muted-foreground shrink-0 text-xs whitespace-nowrap">
            {tMobile('stepOf', { step: stepIndex + 1, total: stepLabels.length })}
          </span>
        </div>
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${stepLabels.length}, minmax(0, 1fr))` }}
        >
          {stepLabels.map((label, i) => (
            <div key={label} className="flex flex-col gap-1">
              <span
                className={cn(
                  'h-1 rounded-full transition-colors duration-300',
                  i <= stepIndex ? 'bg-primary' : 'bg-border',
                )}
              />
              <span
                className={cn(
                  'truncate text-[11px] transition-colors duration-300',
                  i === stepIndex
                    ? 'text-primary-strong font-semibold'
                    : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/*
        Each step fills this and owns its own scroll region - most are one
        scrollable panel, but validate and summary also pin a footer to the
        bottom, which only works if this wrapper isn't scrollable itself.
        The stepper above stays full width; on a wide screen the steps sit in
        a centered column instead of stretching edge to edge. `overflow-x-clip`
        (not `hidden`, which would make this a scroll container) keeps a step
        sliding in from the side from flashing a horizontal scrollbar.
      */}
      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col overflow-x-clip">
        {children}
      </div>
    </div>
  );
}

/**
 * The bar pinned under a step: its action, an optional second one below it,
 * and an optional hint. One component so every step's buttons are the same
 * size, whichever source the import came from.
 */
export function StepFooter({
  action,
  disabled,
  onAction,
  secondary,
  hint,
}: {
  action: string;
  disabled?: boolean;
  onAction: () => void;
  secondary?: { label: string; onAction: () => void };
  hint?: string;
}) {
  return (
    <div className="bg-card flex shrink-0 flex-col gap-1.5 border-t p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <Button className="h-12 text-base" disabled={disabled} onClick={onAction}>
        {action}
      </Button>
      {secondary && (
        <Button
          variant="ghost"
          className="h-12 text-base"
          onClick={secondary.onAction}
        >
          {secondary.label}
        </Button>
      )}
      {hint && (
        <span className="text-muted-foreground text-center text-xs">
          {hint}
        </span>
      )}
    </div>
  );
}
