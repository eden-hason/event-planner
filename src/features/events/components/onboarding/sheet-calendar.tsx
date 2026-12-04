'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** `YYYY-MM-DD` for a calendar day, with no timezone in between. */
function iso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Today as `YYYY-MM-DD`, in the viewer's own timezone rather than UTC. */
export function todayISO(): string {
  const now = new Date();
  return iso(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * The date step's month grid, drawn inline so the day is one tap and never a
 * native picker that differs per phone. Weeks start on Sunday, as in Israel.
 * Days before today are shown but cannot be picked.
 */
export function SheetCalendar({
  value,
  onPick,
}: {
  value: string | null;
  onPick: (isoDate: string) => void;
}) {
  const t = useTranslations('onboarding.date');
  const locale = useLocale();
  const today = todayISO();

  const [cursor, setCursor] = useState(() => {
    const [y, m] = (value ?? today).split('-').map(Number);
    return { year: y, month: m - 1 };
  });

  const { year, month } = cursor;
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month, 1)));

  const weekdays = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' });
    // 2023-01-01 was a Sunday.
    return Array.from({ length: 7 }, (_, i) => format.format(new Date(Date.UTC(2023, 0, 1 + i))));
  }, [locale]);

  const leading = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const [todayYear, todayMonth] = today.split('-').map(Number);
  const atFirstMonth = year === todayYear && month === todayMonth - 1;

  const shift = (by: number) =>
    setCursor(({ year: y, month: m }) => {
      const next = new Date(Date.UTC(y, m + by, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });

  return (
    <div className="rounded-[20px] border border-[var(--kt-border)] bg-[var(--kt-card)] px-3 pt-3 pb-2 shadow-[var(--kt-card-shadow)]">
      <div className="flex items-center justify-between px-1 pb-2">
        <button
          type="button"
          aria-label={t('prevMonth')}
          disabled={atFirstMonth}
          onClick={() => shift(-1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--kt-border)] text-[var(--kt-ink)] disabled:cursor-default disabled:opacity-35"
        >
          <ChevronRight className="size-[18px] ltr:rotate-180" />
        </button>
        <span className="text-base font-bold text-[var(--kt-ink)]">{monthLabel}</span>
        <button
          type="button"
          aria-label={t('nextMonth')}
          onClick={() => shift(1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--kt-border)] text-[var(--kt-ink)]"
        >
          <ChevronLeft className="size-[18px] ltr:rotate-180" />
        </button>
      </div>
      <div role="grid" aria-label={monthLabel} className="grid grid-cols-7 gap-y-0.5">
        {weekdays.map((day, i) => (
          <div
            key={i}
            role="columnheader"
            className="text-center text-[13px] font-semibold text-[var(--kt-ink-faint)]"
          >
            {day}
          </div>
        ))}
        {Array.from({ length: leading }, (_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = iso(year, month, i + 1);
          const past = day < today;
          const selected = day === value;
          return (
            <div key={day} className="flex h-[34px] items-center justify-center">
              <button
                type="button"
                role="gridcell"
                aria-selected={selected}
                aria-current={day === today ? 'date' : undefined}
                disabled={past}
                onClick={() => onPick(day)}
                className={cn(
                  'flex size-[34px] cursor-pointer items-center justify-center rounded-full font-rubik text-[15px] transition-colors',
                  selected
                    ? 'bg-[var(--kt-brand)] font-bold text-white'
                    : 'text-[var(--kt-ink)] hover:bg-[var(--kt-brand-soft)]',
                  day === today && !selected && 'font-bold text-[var(--kt-brand-text)]',
                  past && 'cursor-default text-[var(--kt-ink-ghost)] hover:bg-transparent',
                )}
              >
                {i + 1}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
