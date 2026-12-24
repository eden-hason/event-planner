'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { he, enUS } from 'date-fns/locale';
import { Calendar as CalendarIcon } from 'lucide-react';
import { useLocale } from 'next-intl';
import type { Matcher } from 'react-day-picker';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface DatePickerProps
  extends Omit<React.ComponentProps<typeof Button>, 'children' | 'variant' | 'asChild'>,
    Pick<React.ComponentProps<typeof Calendar>, 'captionLayout' | 'startMonth' | 'endMonth'> {
  date?: Date;
  onDateChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Days that cannot be picked, e.g. `{ after: lastDay }`. */
  disabledDays?: Matcher | Matcher[];
  /** How the picked date reads, as a date-fns format. Written out in full by default. */
  displayFormat?: string;
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = 'Pick a date',
  disabled = false,
  disabledDays,
  displayFormat = 'PPP',
  captionLayout,
  startMonth,
  endMonth,
  className,
  ...buttonProps
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const locale = useLocale();
  const dateFnsLocale = locale === 'he' ? he : enUS;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {/* The rest carries what FormControl sets: the id its label points at, and the error state */}
        <Button
          {...buttonProps}
          variant={'outline'}
          className={cn(
            'w-full justify-start text-start font-normal',
            !date && 'text-muted-foreground',
            className,
          )}
          disabled={disabled}
        >
          <CalendarIcon className="me-2 h-4 w-4" />
          {date ? format(date, displayFormat, { locale: dateFnsLocale }) : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          defaultMonth={date}
          disabled={disabledDays}
          captionLayout={captionLayout}
          startMonth={startMonth}
          endMonth={endMonth}
          onSelect={(d) => {
            onDateChange?.(d);
            setOpen(false);
          }}
          locale={dateFnsLocale}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
