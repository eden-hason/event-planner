'use client';

import { useState } from 'react';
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
import { addSaveTheDateAdmin } from '../actions/event-controls';
import { useControlAction } from './use-control-action';
import { ADD_SAVE_THE_DATE_LABEL } from '../utils/labels';

/**
 * Adds a Save the Date to an Event on the current Message Plan, the Extra an
 * Operator sells for it (ADR 0064). It is added undated; the Owner dates it,
 * writes it and uploads its image or video. Recording the payment is the
 * package band's job.
 */
export function AddSaveTheDateDialog({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useControlAction(() => setOpen(false));

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="shrink-0 text-[13px]">
          <Plus className="size-[15px]" />
          {ADD_SAVE_THE_DATE_LABEL}
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{ADD_SAVE_THE_DATE_LABEL}</DialogTitle>
          <DialogDescription>
            הודעה לכל מי שלא סירב, לפני ההזמנה, בלי מועד. בעלי האירוע יקבעו מתי היא יוצאת ויכולים לצרף לה תמונה או סרטון משלה
          </DialogDescription>
        </DialogHeader>

        <p className="text-muted-foreground text-[12.5px]">
          אפשר להוסיף רק אחת, ורק כל עוד ההזמנה לא נשלחה. את התשלום עליה רושמים בנפרד
        </p>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            ביטול
          </Button>
          <Button type="button" onClick={() => run(() => addSaveTheDateAdmin(eventId))} disabled={pending}>
            {pending ? 'מוסיפים' : 'הוספה'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
