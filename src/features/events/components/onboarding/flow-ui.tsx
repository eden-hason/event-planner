'use client';

import Image from 'next/image';
import type { ComponentProps, ReactNode } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The parts the sign-in screen (ADR 0059) and the onboarding sheet (ADR 0060)
 * are built from, so the two read as one product with the app behind them.
 * Colours come from the `[data-kt-flow]` palette in globals.css, which follows
 * the app's theme; `FlowSurface` sets it, and anything rendered outside one
 * (the sheet's own panel) sets `data-kt-flow` itself.
 */

/** The full-page canvas: the flow palette, the soft brand wash, right to left. */
export function FlowSurface({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-kt-flow=""
      dir="rtl"
      className={cn(
        'relative flex min-h-svh flex-col bg-[var(--kt-surface)] font-heebo text-[var(--kt-ink)]',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{ backgroundImage: 'var(--kt-wash)' }}
      />
      <div className="relative flex min-h-svh flex-col">{children}</div>
    </div>
  );
}

/** The Kululu lockup, as the app's own top bar draws it. */
export function FlowLogo({ className }: { className?: string }) {
  return (
    // A logotype reads left to right in either direction.
    <div dir="ltr" className={cn('flex items-center gap-2', className)}>
      <Image
        src="/kululu-logo-gray.svg"
        alt=""
        width={41}
        height={32}
        priority
        className="h-7 w-auto md:h-8"
      />
      <span className="text-xl font-semibold text-[var(--kt-ink)] md:text-[22px]">
        Kululu
      </span>
    </div>
  );
}

/** The round header control: back (pointing the way back reads) or close. */
export function FlowCircleButton({
  icon,
  label,
  onClick,
  className,
}: {
  icon: 'back' | 'close';
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--kt-border)] bg-[var(--kt-card)] text-[var(--kt-ink)] shadow-[var(--kt-button-shadow)] transition-colors hover:border-[var(--kt-border-strong)]',
        className,
      )}
    >
      {icon === 'back' ? (
        // Back in RTL points right; the glyph is mirrored for LTR.
        <ChevronRight className="size-4 ltr:rotate-180" aria-hidden />
      ) : (
        <X className="size-4" aria-hidden />
      )}
    </button>
  );
}

type PillVariant = 'primary' | 'outline' | 'text';

/**
 * A full-width pill. `primary` is the one brand action on a screen, `outline`
 * a second way forward, `text` a quiet one.
 */
export function FlowPill({
  variant = 'primary',
  pending = false,
  disabled = false,
  className,
  children,
  type = 'button',
  ...props
}: Omit<ComponentProps<'button'>, 'disabled'> & {
  variant?: PillVariant;
  /** Working on it: the action they just took, not one that went away. */
  pending?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cn(
        // The app's default button size (`Button`'s `default`): h-9, text-sm.
        'relative flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-colors [&_svg:not([class*=size-])]:size-4',
        variant === 'primary' &&
          (pending
            ? 'w-full cursor-wait bg-[var(--kt-brand-deep)] text-white'
            : disabled
              ? 'w-full cursor-default bg-[var(--kt-disabled)] text-[var(--kt-on-disabled)]'
              : 'w-full cursor-pointer bg-[var(--kt-brand)] text-white shadow-[var(--kt-brand-shadow)] hover:bg-[var(--kt-brand-deep)]'),
        variant === 'outline' &&
          'w-full cursor-pointer border-[1.5px] border-[var(--kt-border-strong)] bg-[var(--kt-card)] text-[var(--kt-ink)] hover:border-[var(--kt-ink-ghost)] disabled:cursor-default disabled:opacity-60',
        variant === 'text' &&
          'cursor-pointer bg-transparent text-[var(--kt-brand-text)] hover:text-[var(--kt-brand)] disabled:cursor-default disabled:opacity-60',
        className,
      )}
    >
      {children}
    </button>
  );
}

/** The quiet way past an optional question - "we don't have a date yet". */
export function FlowSkip({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-9 cursor-pointer bg-transparent text-sm font-semibold text-[var(--kt-ink-muted)] underline decoration-[var(--kt-border-strong)] underline-offset-4 transition-colors hover:text-[var(--kt-ink)]"
    >
      {children}
    </button>
  );
}

/** A screen's headline and its one supporting line. */
export function FlowHeading({
  title,
  subtitle,
  center = false,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-2', center && 'text-center', className)}>
      <h1 className="text-2xl leading-tight font-extrabold tracking-[-0.01em] text-balance text-[var(--kt-ink)]">
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm leading-relaxed text-pretty text-[var(--kt-ink-muted)]">
          {subtitle}
        </p>
      )}
    </div>
  );
}

/**
 * The box every typed field shares, at the app's `Input` size (h-9, 16px text
 * on phones so iOS does not zoom, 14px from md); focus is the brand outline
 * and its halo.
 */
export const FLOW_FIELD =
  'flex h-9 w-full items-center overflow-hidden rounded-md border border-[var(--kt-border-strong)] bg-[var(--kt-field)] transition-[border-color,box-shadow] focus-within:border-[var(--kt-brand)] focus-within:shadow-[0_0_0_3px_var(--kt-brand-ring)]';

/** A text field without a label of its own. `prefix` sits inside the box, before the input. */
export function FlowInput({
  invalid = false,
  prefix,
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'prefix'> & {
  invalid?: boolean;
  prefix?: ReactNode;
}) {
  return (
    <div
      className={cn(
        FLOW_FIELD,
        invalid && 'border-[var(--kt-danger)] focus-within:border-[var(--kt-danger)]',
      )}
    >
      {prefix}
      <input
        {...props}
        aria-invalid={invalid || undefined}
        className={cn(
          'h-full min-w-0 flex-1 border-none bg-transparent px-3 text-base text-[var(--kt-ink)] outline-none placeholder:text-[var(--kt-ink-ghost)] md:text-sm',
          className,
        )}
      />
    </div>
  );
}

/** A labelled text field. */
export function FlowField({
  id,
  label,
  hint,
  optional,
  ...props
}: ComponentProps<typeof FlowInput> & {
  id: string;
  label: string;
  hint?: ReactNode;
  /** Shown after the label, quieter: "(optional)". */
  optional?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-[var(--kt-ink-muted)]">
        {label}
        {optional && (
          <span className="font-medium text-[var(--kt-ink-faint)]"> {optional}</span>
        )}
      </label>
      <FlowInput id={id} {...props} />
      {hint && <div className="text-xs leading-normal text-[var(--kt-ink-faint)]">{hint}</div>}
    </div>
  );
}

/** A hairline either side of a word ("or") between two ways forward. */
export function FlowDivider({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-3 text-xs text-[var(--kt-ink-faint)]', className)}>
      <div className="h-px flex-1 bg-[var(--kt-border)]" />
      {children}
      <div className="h-px flex-1 bg-[var(--kt-border)]" />
    </div>
  );
}

/** Inline validation, under the input it is about. Never a toast. */
export function FlowError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm font-medium text-[var(--kt-danger)]">
      {children}
    </p>
  );
}

/**
 * How far through the questions: done segments in brand, the current one
 * wider, the rest faint. `current` is 1-based.
 */
export function FlowProgress({
  current,
  total,
  label,
  thin = false,
  className,
}: {
  current: number;
  total: number;
  label: string;
  /** The smaller bar on a Draft Event card. */
  thin?: boolean;
  className?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={current}
      aria-valuemin={1}
      aria-valuemax={total}
      className={cn('flex w-full gap-1.5', className)}
    >
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={cn(
            'rounded-full transition-[flex-grow,background-color] duration-[250ms] ease-out',
            thin ? 'h-[5px]' : 'h-1.5',
            i + 1 === current ? 'grow-[2.2]' : 'grow',
            i + 1 <= current ? 'bg-[var(--kt-brand)]' : 'bg-[var(--kt-track)]',
          )}
          style={{ flexBasis: 0 }}
        />
      ))}
    </div>
  );
}
