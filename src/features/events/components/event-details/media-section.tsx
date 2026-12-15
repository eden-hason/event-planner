'use client';

import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { IconMail, IconPhoto } from '@tabler/icons-react';
import { Link } from '@/i18n/navigation';
import { buildNavUrl, type NavHref } from '@/components/layout/nav-urls';
import { ATTACHMENT_ICONS } from '@/features/schedules';
import type { EventDetailsFormValues } from '../../schemas';
import { SECTION_IDS, useEventDetails } from './event-details-context';
import { SectionCard, SectionStatus } from './section-card';

/**
 * What the WhatsApp messages attach, on the current Message Plan, shown read
 * only (ADR 0065). Each message chooses and uploads its own on its Schedule:
 * the Invitation the Event's invitation image or video, which this card shows
 * with the way there, and each Follow-up the same image, one of its own or
 * nothing.
 *
 * Read only so there is one place to change it: the Invitation's screen,
 * which also refuses once the Invitation is sent. A Classic Event keeps the
 * invitation image section instead.
 */
export function MediaSection() {
  const t = useTranslations('eventDetails.media');
  const form = useFormContext<EventDetailsFormValues>();
  const { eventId, media } = useEventDetails();
  if (!media) return null;

  const invitation = media.invitation;
  const imageUrl = form.watch('invitations.imageUrl');
  const videoUrl = form.watch('invitationVideoUrl');
  const choice = invitation?.attachment ?? 'none';
  const fileUrl = choice === 'image' ? imageUrl : choice === 'video' ? videoUrl : '';
  const Icon = ATTACHMENT_ICONS[choice];
  const href = invitation
    ? (`${buildNavUrl('/app/schedules', eventId)}?schedule=${invitation.scheduleId}` as NavHref)
    : null;

  return (
    <SectionCard
      id={SECTION_IDS.invitation}
      icon={<IconPhoto className="text-primary-strong" stroke={2} />}
      title={t('title')}
      description={t('description')}
      contentClassName="flex flex-col gap-4"
    >
      {!invitation ? (
        <p className="text-muted-foreground text-sm">{t('noInvitation')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="bg-primary/10 text-primary-strong flex size-9 shrink-0 items-center justify-center rounded-[10px]"
            >
              <IconMail size={20} />
            </span>
            <strong className="min-w-0 flex-1 text-base leading-tight">{t('invitationTitle')}</strong>
            {invitation.sent ? (
              <SectionStatus tone="muted" label={t('sent')} />
            ) : (
              <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
                <Icon size={15} />
                {t(`types.${choice}`)}
              </span>
            )}
          </div>

          {choice === 'image' && fileUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fileUrl}
              alt={t('imageName')}
              className="max-h-64 w-full rounded-[14px] border object-cover"
            />
          ) : choice === 'video' && fileUrl ? (
            <video
              src={fileUrl}
              controls
              preload="metadata"
              className="max-h-64 w-full rounded-[14px] border bg-black"
            />
          ) : (
            <div className="bg-muted/60 text-muted-foreground rounded-xl px-4 py-3.5 text-sm">
              {t('types.none')}
            </div>
          )}

          {href && (
            <Link
              href={href}
              className="text-primary-strong text-sm font-semibold underline underline-offset-2"
            >
              {t('edit')}
            </Link>
          )}
        </div>
      )}

      <p className="text-muted-foreground text-xs">{t('followUps')}</p>
    </SectionCard>
  );
}
