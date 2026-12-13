'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { IconCircleCheckFilled, IconReplace, IconTrash, IconUpload } from '@tabler/icons-react';
import { TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { FileUpload, FileUploadDropzone, FileUploadTrigger } from '@/components/ui/file-upload';
import {
  IMAGE_MAX_BYTES,
  VIDEO_MAX_BYTES,
  uploadSaveTheDateImage,
  uploadSaveTheDateVideo,
} from '@/lib/storage';
import { cn } from '@/lib/utils';

import { updateMessagePlanSchedule } from '../actions';
import { SAVE_THE_DATE_ATTACHMENTS, type Attachment } from '../message-plan';
import type { MessagePlanSaveInput } from '../schemas/message-plan';
import { ATTACHMENT_ICONS } from './attachment-icons';
import { useMessagePlanSettings } from './message-plan-settings-context';
import { SettingsCard } from './settings-card';

const ACCEPT = {
  image: 'image/png,image/jpeg,image/webp',
  video: 'video/mp4',
} as const;
const MAX_BYTES = { image: IMAGE_MAX_BYTES, video: VIDEO_MAX_BYTES } as const;

type Medium = 'image' | 'video';

/** "12.4MB", the unit the limit is stated in. */
function formatMegabytes(bytes: number): string {
  return `${Number((bytes / (1024 * 1024)).toFixed(1))}MB`;
}

type Rejected = { name: string; size: number; reason: 'tooLarge' | 'wrongType' | 'failed' };

/**
 * What a Save the Date attaches (ADR 0064): its own image, its own video or
 * nothing, uploaded here on the Schedule rather than on the Event details
 * page, so it never replaces the invitation image the RSVP page and Home show.
 *
 * Saved the moment a file is picked or a choice is made, like the invitation
 * video, rather than by the page's Save: the storage URL is what gets saved,
 * and picking image or video with no file yet only opens its upload. The
 * page refresh the save triggers brings the new choice back through the
 * settings context. Rendered on the Save the Date only.
 */
export function SaveTheDateMediaCard({ lockBadge }: { lockBadge?: ReactNode }) {
  const t = useTranslations('schedules.messagePlan.saveTheDateMedia');
  const locale = useLocale();
  const { scheduleId, stage, event, attachment, ownImageUrl, ownVideoUrl, editable } =
    useMessagePlanSettings();

  const saved: Attachment = attachment ?? 'none';
  // The tab being looked at: a medium with no file yet is opened here before
  // anything is saved.
  const [shown, setShown] = React.useState<Attachment>(saved);
  React.useEffect(() => setShown(saved), [saved]);

  const [files, setFiles] = React.useState<File[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [pending, setPending] = React.useState<{ name: string; size: number } | null>(null);
  const [rejected, setRejected] = React.useState<Rejected | null>(null);

  if (stage !== 'save_the_date') return null;

  const urlOf = (medium: Medium) => (medium === 'image' ? ownImageUrl : ownVideoUrl);

  const save = async (input: MessagePlanSaveInput, success: string) => {
    setBusy(true);
    const promise = updateMessagePlanSchedule(scheduleId, input).then((result) => {
      if (!result.success) throw new Error(result.message ?? t('saveFailed'));
    });
    toast.promise(promise, {
      loading: t('saving'),
      success,
      error: (err) => (err instanceof Error ? err.message : t('saveFailed')),
    });
    try {
      await promise;
    } catch {
      // the toast says it
    } finally {
      setBusy(false);
    }
  };

  const choose = (next: Attachment) => {
    setRejected(null);
    setShown(next);
    // Saved now only when there is something to send: none always is, a
    // medium once its file is uploaded. Otherwise the upload saves it.
    if (next === saved) return;
    if (next === 'none' || urlOf(next)) void save({ attachment: next }, t('saved'));
  };

  const upload = async (medium: Medium, next: File[]) => {
    setFiles(next);
    const file = next[0];
    if (!file) return;
    setRejected(null);
    setPending({ name: file.name, size: file.size });
    try {
      const result =
        medium === 'image'
          ? await uploadSaveTheDateImage(file, event.id)
          : await uploadSaveTheDateVideo(file, event.id);
      if (result.error || !result.url) {
        setRejected({ name: file.name, size: file.size, reason: 'failed' });
        return;
      }
      await save(
        medium === 'image'
          ? { ownImageUrl: result.url, attachment: 'image' }
          : { ownVideoUrl: result.url, attachment: 'video' },
        t('saved'),
      );
    } catch {
      setRejected({ name: file.name, size: file.size, reason: 'failed' });
    } finally {
      setPending(null);
      setFiles([]);
    }
  };

  const remove = (medium: Medium) =>
    save(
      medium === 'image'
        ? { ownImageUrl: null, ...(saved === 'image' ? { attachment: 'none' as const } : {}) }
        : { ownVideoUrl: null, ...(saved === 'video' ? { attachment: 'none' as const } : {}) },
      t('saved'),
    );

  const reject = (medium: Medium, file: File) => {
    setFiles([]);
    setRejected({
      name: file.name,
      size: file.size,
      reason: file.size > MAX_BYTES[medium] ? 'tooLarge' : 'wrongType',
    });
  };

  const medium: Medium | null = shown === 'none' ? null : shown;
  const url = medium ? urlOf(medium) : null;

  return (
    <SettingsCard title={t('cardTitle')} aside={!editable ? lockBadge : undefined}>
      <div role="radiogroup" aria-label={t('cardTitle')} className="grid grid-cols-3 gap-2">
        {SAVE_THE_DATE_ATTACHMENTS.map((value) => {
          const Icon = ATTACHMENT_ICONS[value];
          const checked = value === shown;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={checked}
              disabled={!editable || busy}
              onClick={() => choose(value)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl border-[1.5px] px-2 py-2.5 text-xs font-semibold transition-colors',
                checked ? 'border-primary-strong bg-primary/5' : 'border-border',
                editable && !checked && 'hover:border-primary-strong/50 cursor-pointer',
              )}
            >
              <Icon size={18} className={checked ? 'text-primary-strong' : 'text-muted-foreground'} />
              {t(`options.${value}`)}
            </button>
          );
        })}
      </div>

      {medium && (
        <FileUpload
          key={medium}
          value={files}
          onValueChange={(next) => upload(medium, next)}
          onFileReject={(file) => reject(medium, file)}
          accept={ACCEPT[medium]}
          // FileUpload falls back to 'ltr' and sets it on its own root.
          dir={locale === 'he' ? 'rtl' : 'ltr'}
          maxFiles={1}
          maxSize={MAX_BYTES[medium]}
          disabled={!editable || busy || pending !== null}
          className="contents"
        >
          {rejected ? (
            <div className="border-destructive/40 bg-destructive/10 flex flex-col gap-2.5 rounded-[14px] border p-3.5">
              <div className="flex items-start gap-2.5">
                <TriangleAlert className="text-destructive mt-0.5 size-4 shrink-0" />
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {rejected.reason === 'tooLarge'
                    ? t('tooLarge', {
                        name: rejected.name,
                        size: formatMegabytes(rejected.size),
                        max: formatMegabytes(MAX_BYTES[medium]),
                      })
                    : rejected.reason === 'wrongType'
                      ? t('wrongType', { name: rejected.name })
                      : t('failed')}
                </p>
              </div>
              {editable && (
                <FileUploadTrigger asChild>
                  <Button type="button" variant="outline" className="h-9 rounded-[10px] font-bold">
                    {t('pickAnother')}
                  </Button>
                </FileUploadTrigger>
              )}
            </div>
          ) : pending ? (
            <div className="bg-muted flex h-[96px] flex-col items-center justify-center gap-2.5 rounded-[14px] border">
              <span className="text-muted-foreground text-[13px] font-bold">{t('uploading')}</span>
              <span className="bg-border block h-1.5 w-[180px] overflow-hidden rounded-full">
                <span className="bg-primary block h-full w-2/3 animate-pulse rounded-full" />
              </span>
            </div>
          ) : url ? (
            <div className="flex flex-col gap-2.5">
              <div className="bg-muted/50 flex items-center gap-2.5 rounded-[14px] border p-3">
                <IconCircleCheckFilled size={20} className="text-success shrink-0" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-[13.5px] font-bold">{t('uploaded')}</p>
                  <p className="text-muted-foreground text-xs">{t('uploadedHint')}</p>
                </div>
              </div>
              {editable && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <FileUploadTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      className="h-9 rounded-[10px] font-semibold sm:flex-1"
                    >
                      <IconReplace size={15} />
                      {t('replace')}
                    </Button>
                  </FileUploadTrigger>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    className="border-destructive/25 text-destructive hover:text-destructive hover:bg-destructive/5 h-9 rounded-[10px] font-semibold"
                    onClick={() => remove(medium)}
                  >
                    <IconTrash size={15} />
                    {t('remove')}
                  </Button>
                </div>
              )}
            </div>
          ) : editable ? (
            <div className="flex flex-col gap-2">
              <FileUploadDropzone
                className={cn(
                  'border-primary-strong/40 bg-primary/5 cursor-pointer rounded-[14px] border-[1.5px] border-dashed px-3.5 py-[18px]',
                  'hover:bg-primary/10 data-[dragging]:border-primary-strong data-[dragging]:bg-primary/10 transition-colors duration-200',
                )}
              >
                <div className="flex flex-col items-center gap-2 text-center">
                  <span className="bg-primary/10 text-primary-strong flex size-[38px] items-center justify-center rounded-xl">
                    <IconUpload size={18} />
                  </span>
                  <p className="text-[14px] font-bold">
                    {medium === 'image' ? t('uploadImage') : t('uploadVideo')}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {t(medium === 'image' ? 'imageHint' : 'videoHint', {
                      max: formatMegabytes(MAX_BYTES[medium]),
                    })}
                  </p>
                </div>
              </FileUploadDropzone>
              <p className="text-muted-foreground text-xs">{t('missing')}</p>
            </div>
          ) : (
            <p className="text-muted-foreground text-xs">{t('missing')}</p>
          )}
        </FileUpload>
      )}

      <p className="text-muted-foreground text-xs">{t('help')}</p>
    </SettingsCard>
  );
}
