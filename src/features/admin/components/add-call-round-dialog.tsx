'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createCallPlan } from '@/features/calls/actions/call-plans';
import { cn } from '@/lib/utils';
import { audienceCountLabel } from '../utils/labels';

export type PlanningEvent = { id: string; title: string; pending: number; confirmed: number };

const TARGETS = [
  { value: 'pending', label: 'ממתינים לתשובה' },
  { value: 'confirmed', label: 'אישרו הגעה' },
] as const;

/** Pending unless only confirmed guests exist - an empty list chases the pending. */
function defaultTarget(event: PlanningEvent | undefined): 'pending' | 'confirmed' {
  return !event?.pending && event?.confirmed ? 'confirmed' : 'pending';
}

/**
 * Creates the plan only. Starting it is a separate act, and the dialog says so
 * rather than leaving an Operator to discover it.
 *
 * The audience helper is deliberately phrased as "today": the snapshot happens
 * at Start, so this number is context for choosing a target, not a promise
 * about who will be called. For the same reason a plan can be made while the
 * target is empty: guests added before Start are in the snapshot.
 */
export function AddCallRoundDialog({
  events,
  eventId,
}: {
  events: PlanningEvent[];
  /** Pre-selects and locks the event when opened from an event workspace */
  eventId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [selectedEvent, setSelectedEvent] = useState(eventId ?? events[0]?.id ?? '');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [target, setTarget] = useState<'pending' | 'confirmed'>(
    defaultTarget(events.find((event) => event.id === (eventId ?? events[0]?.id))),
  );

  const chosen = events.find((event) => event.id === selectedEvent);
  const audience = chosen ? (target === 'pending' ? chosen.pending : chosen.confirmed) : 0;

  function submit() {
    if (!selectedEvent || !date) {
      toast.error('צריך לבחור אירוע ותאריך');
      return;
    }

    startTransition(async () => {
      const result = await createCallPlan({
        eventId: selectedEvent,
        scheduledDate: date,
        scheduledTime: time,
        targetStatus: target,
      });

      if (result.success) {
        toast.success(result.message);
        setOpen(false);
        setDate('');
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="shrink-0 text-[13px]">
          <Plus className="size-[15px]" />
          הוספת סבב שיחות
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>הוספת סבב שיחות</DialogTitle>
          <DialogDescription>
            יוצר רק את התוכנית. מתחילים אותה כשמוכנים להתקשר
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="call-plan-event">אירוע</Label>
            <Select
              value={selectedEvent}
              onValueChange={(value) => {
                setSelectedEvent(value);
                const next = events.find((event) => event.id === value);
                setTarget(defaultTarget(next));
              }}
              disabled={!!eventId}
            >
              <SelectTrigger id="call-plan-event" className="w-full">
                <SelectValue placeholder="בחירת אירוע" />
              </SelectTrigger>
              <SelectContent>
                {events.map((event) => (
                  <SelectItem key={event.id} value={event.id}>
                    {event.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="call-plan-date">תאריך</Label>
              <Input
                id="call-plan-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <div className="flex w-32 flex-col gap-1.5">
              <Label htmlFor="call-plan-time">שעה</Label>
              <Input
                id="call-plan-time"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>קהל היעד</Label>
            <div className="flex gap-2">
              {TARGETS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTarget(option.value)}
                  className={cn(
                    'flex-1 rounded-md border px-3 py-1.5 text-[13px] font-medium',
                    target === option.value
                      ? 'border-primary-strong bg-primary text-primary-foreground'
                      : 'bg-card hover:bg-accent',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="text-muted-foreground text-[12.5px]">
              היום: {audienceCountLabel(target, audience)}.
              קהל היעד נקבע ברגע שהסבב מתחיל, לא עכשיו
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            ביטול
          </Button>
          <Button type="button" onClick={submit} disabled={pending}>
            יצירת תוכנית
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
