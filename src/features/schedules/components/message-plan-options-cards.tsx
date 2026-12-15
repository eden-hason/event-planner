'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { Switch } from '@/components/ui/toggle-switch';

import { effectiveGift } from '../message-plan';
import { isGiftingEnabled } from '../utils/event-config';
import { timingNote } from '../utils/message-plan-editor';
import { useDueTime } from './due-time-context';
import { useMessagePlanSettings } from './message-plan-settings-context';
import { SettingsCard } from './settings-card';

/**
 * The gift switch on the Reminder and the Thank You (brief 6.4). Offered only
 * once the Gifting page is set up; until then, the way to set it up.
 * Rendered on those two stages only.
 */
export function MessagePlanGiftCard({ lockBadge }: { lockBadge?: ReactNode }) {
  const t = useTranslations('schedules.messagePlan.gift');
  const { event, giftButton, setGiftButton, editable, isSaving } = useMessagePlanSettings();
  const available = isGiftingEnabled(event.eventSettings);

  return (
    <SettingsCard title={t('cardTitle')} aside={!editable ? lockBadge : undefined}>
      <label className="flex items-center justify-between gap-3">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold">{t('label')}</span>
          <span className="text-muted-foreground text-xs">
            {available ? t('description') : t('notSetUp')}
          </span>
        </span>
        <Switch
          checked={effectiveGift(giftButton, event)}
          onCheckedChange={setGiftButton}
          disabled={!editable || isSaving || !available}
        />
      </label>
      {!available && (
        <Link
          href={`/app/${event.id}/gifting`}
          className="text-primary-strong text-xs font-semibold underline underline-offset-2"
        >
          {t('setUp')}
        </Link>
      )}
    </SettingsCard>
  );
}

/**
 * The line under the timing card (brief 6.5): which Kululu wording the
 * Reminder's day gives, or why a Thank You after a Friday Event is on Sunday.
 */
export function MessagePlanTimingNote({ eventDate }: { eventDate: string | null }) {
  const t = useTranslations('schedules.messagePlan.timing');
  const { stage, wording } = useMessagePlanSettings();
  const { scheduledDate } = useDueTime();
  const note = timingNote({ stage, eventDate, scheduledDate: scheduledDate || null, wording });
  if (!note) return null;
  return <p className="text-muted-foreground text-xs">{t(note)}</p>;
}
