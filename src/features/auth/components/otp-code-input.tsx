'use client';

import type { Ref } from 'react';
import { cn } from '@/lib/utils';

/**
 * Six code boxes. The boxes are presentation; one real input sits invisibly
 * over them so paste, autofill and the OS one-time-code hint all keep working.
 */
export function OtpCodeInput({
  value,
  onChange,
  label,
  inputRef,
  name = 'token',
  invalid = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  inputRef?: Ref<HTMLInputElement>;
  name?: string;
  /** The code was refused: every box turns the danger colour until it is edited. */
  invalid?: boolean;
}) {
  return (
    <div className="relative my-5">
      <div dir="ltr" className="flex justify-center gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className={cn(
              // 48x58 per the design; may give up a pixel on a 375px screen.
              'flex h-[58px] w-12 min-w-0 items-center justify-center rounded-[14px] bg-[var(--kt-field)] font-rubik text-[26px] font-bold text-[var(--kt-ink)] transition-colors',
              invalid
                ? 'border-[1.5px] border-[var(--kt-danger)]'
                : i === value.length
                  ? 'border-2 border-[var(--kt-brand)] shadow-[0_0_0_4px_var(--kt-brand-ring)]'
                  : 'border-[1.5px] border-[var(--kt-border)]',
            )}
          >
            {value[i] ?? ''}
          </div>
        ))}
      </div>
      <input
        ref={inputRef}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        maxLength={6}
        autoComplete="one-time-code"
        required
        aria-label={label}
        className="absolute inset-0 h-full w-full opacity-[0.01]"
      />
    </div>
  );
}
