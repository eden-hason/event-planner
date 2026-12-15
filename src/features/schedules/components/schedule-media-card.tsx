'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  IconCircleCheckFilled,
  IconPhoto,
  IconReplace,
  IconTrash,
  IconUpload,
  type Icon,
} from '@tabler/icons-react';
import { TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FileUpload, FileUploadDropzone, FileUploadTrigger } from '@/components/ui/file-upload';
import {
  IMAGE_MAX_BYTES,
  VIDEO_MAX_BYTES,
  uploadFollowUpImage,
  uploadInvitationImage,
  uploadInvitationVideo,
  uploadSaveTheDateImage,
  uploadSaveTheDateVideo,
  type UploadResult,
} from '@/lib/storage';
import { cn } from '@/lib/utils';

import {
  updateInvitationMedia,
  updateMessagePlanSchedule,
  type UpdateMessagePlanScheduleState,
} from '../actions';
import { SAVE_THE_DATE_ATTACHMENTS, isAttachmentStage, type Attachment } from '../message-plan';
import type { InvitationMediaInput, MessagePlanSaveInput } from '../schemas/message-plan';
import {
  followUpChoiceDropsOwnImage,
  followUpMediaChoice,
  followUpMediaChoices,
  followUpMediaSave,
} from '../utils/schedule-media';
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

type Save = () => Promise<UpdateMessagePlanScheduleState>;
type ConfirmKind = 'confirmRemove' | 'confirmEventImage';
type Confirm = { kind: ConfirmKind; count?: number };

/** One choice on the card, as the stage offers it. */
type Choice = {
  value: string;
  icon: Icon;
  /** The kind of file it attaches, null for none. */
  medium: Medium | null;
  /** The file it would send. */
  url: string | null;
  /**
   * Whether its file is uploaded on this card. False for a Follow-up's
   * "invitation image", which is the Invitation's to change.
   */
  uploadable: boolean;
};

/**
 * How one stage stores its media. The card is the same on every stage; only
 * where the files live and how a choice is written differ (ADR 0065).
 */
type StageMedia = {
  choices: Choice[];
  saved: string;
  /** The save for picking a choice, or null when it needs a file first. */
  pick: (value: string) => Save | null;
  pickConfirm: (value: string) => Confirm | null;
  upload: (medium: Medium, file: File) => Promise<UploadResult>;
  saveUploaded: (value: string, url: string) => Save;
  remove: (value: string) => Save;
  removeConfirm: (value: string) => Confirm | null;
};

type Settings = ReturnType<typeof useMessagePlanSettings>;

const scheduleSave =
  (scheduleId: string, input: MessagePlanSaveInput): Save =>
  () =>
    updateMessagePlanSchedule(scheduleId, input);

const invitationSave =
  (scheduleId: string, input: InvitationMediaInput): Save =>
  () =>
    updateInvitationMedia(scheduleId, input);

/** The Save the Date: its own image and video, on the Schedule (ADR 0064). */
function saveTheDateMedia(settings: Settings): StageMedia {
  const { scheduleId, event, attachment, ownImageUrl, ownVideoUrl } = settings;
  const saved: Attachment = attachment ?? 'none';
  const urlOf = (value: string) =>
    value === 'image' ? ownImageUrl : value === 'video' ? ownVideoUrl : null;
  return {
    choices: SAVE_THE_DATE_ATTACHMENTS.map((value) => ({
      value,
      icon: ATTACHMENT_ICONS[value],
      medium: value === 'none' ? null : value,
      url: urlOf(value),
      uploadable: true,
    })),
    saved,
    pick: (value) =>
      value === 'none' || urlOf(value)
        ? scheduleSave(scheduleId, { attachment: value as Attachment })
        : null,
    pickConfirm: () => null,
    upload: (medium, file) =>
      medium === 'image'
        ? uploadSaveTheDateImage(file, event.id)
        : uploadSaveTheDateVideo(file, event.id),
    saveUploaded: (value, url) =>
      scheduleSave(
        scheduleId,
        value === 'image'
          ? { ownImageUrl: url, attachment: 'image' }
          : { ownVideoUrl: url, attachment: 'video' },
      ),
    remove: (value) =>
      scheduleSave(scheduleId, {
        ...(value === 'image' ? { ownImageUrl: null } : { ownVideoUrl: null }),
        ...(saved === value ? { attachment: 'none' as const } : {}),
      }),
    removeConfirm: () => null,
  };
}

/**
 * The Invitation: the Event's invitation image and video, which the RSVP page
 * shows and the Follow-ups may attach too. Removing the image a Follow-up
 * still sends is confirmed first.
 */
function invitationMedia(settings: Settings): StageMedia {
  const { scheduleId, event, attachment, followUpsOnEventImage } = settings;
  const saved: Attachment = attachment ?? 'none';
  const imageUrl = event.invitations?.imageUrl ?? null;
  const videoUrl = event.invitationVideoUrl ?? null;
  const urlOf = (value: string) =>
    value === 'image' ? imageUrl : value === 'video' ? videoUrl : null;
  return {
    choices: (['image', 'video', 'none'] as const).map((value) => ({
      value,
      icon: ATTACHMENT_ICONS[value],
      medium: value === 'none' ? null : value,
      url: urlOf(value),
      uploadable: true,
    })),
    saved,
    pick: (value) =>
      value === 'none' || urlOf(value)
        ? invitationSave(scheduleId, { attachment: value as Attachment })
        : null,
    pickConfirm: () => null,
    upload: (medium, file) =>
      medium === 'image'
        ? uploadInvitationImage(file, event.id)
        : uploadInvitationVideo(file, event.id),
    saveUploaded: (value, url) =>
      invitationSave(
        scheduleId,
        value === 'image'
          ? { imageUrl: url, attachment: 'image' }
          : { videoUrl: url, attachment: 'video' },
      ),
    remove: (value) =>
      invitationSave(scheduleId, {
        ...(value === 'image' ? { imageUrl: null } : { videoUrl: null }),
        ...(saved === value ? { attachment: 'none' as const } : {}),
      }),
    removeConfirm: (value) =>
      value === 'image' && followUpsOnEventImage > 0
        ? { kind: 'confirmRemove', count: followUpsOnEventImage }
        : null,
  };
}

/**
 * A Follow-up: the invitation image, an image of its own, or nothing
 * (ADR 0065). Switching from its own image to the invitation image drops the
 * own one, so it is confirmed first.
 */
function followUpMedia(settings: Settings): StageMedia {
  const { scheduleId, event, attachment, ownImageUrl } = settings;
  const stored = { attachment, ownImageUrl };
  const eventImageUrl = event.invitations?.imageUrl ?? null;
  return {
    choices: followUpMediaChoices({ stored, eventImageUrl }).map((value) => ({
      value,
      icon: value === 'none' ? ATTACHMENT_ICONS.none : IconPhoto,
      medium: value === 'none' ? null : 'image',
      url: value === 'event_image' ? eventImageUrl : value === 'own_image' ? ownImageUrl : null,
      uploadable: value === 'own_image',
    })),
    saved: followUpMediaChoice(stored),
    pick: (value) => {
      const input = followUpMediaSave(value as 'event_image' | 'own_image' | 'none', stored);
      return input ? scheduleSave(scheduleId, input) : null;
    },
    pickConfirm: (value) =>
      followUpChoiceDropsOwnImage(value as 'event_image' | 'own_image' | 'none', stored)
        ? { kind: 'confirmEventImage' }
        : null,
    upload: (_medium, file) => uploadFollowUpImage(file, event.id, scheduleId),
    saveUploaded: (_value, url) => scheduleSave(scheduleId, { ownImageUrl: url, attachment: 'image' }),
    remove: () =>
      scheduleSave(scheduleId, {
        ownImageUrl: null,
        // Its own image gone with the choice still on it would read as the
        // invitation image; nothing is what the Owner asked for.
        ...(followUpMediaChoice(stored) === 'own_image' ? { attachment: 'none' as const } : {}),
      }),
    removeConfirm: () => null,
  };
}

function stageMedia(settings: Settings): StageMedia | null {
  switch (settings.stage) {
    case 'save_the_date':
      return saveTheDateMedia(settings);
    case 'invitation':
      return invitationMedia(settings);
    case 'follow_up':
      return followUpMedia(settings);
    default:
      return null;
  }
}

/**
 * What a message attaches, chosen and uploaded on its own Schedule (ADR 0065):
 * the Save the Date its own image or video, the Invitation the Event's
 * invitation image or video, a Follow-up the invitation image or one of its
 * own. Rendered on those three stages only.
 *
 * Saved the moment a file is picked or a choice is made, rather than by the
 * page's Save: the storage URL is what gets saved, and picking a medium with
 * no file yet only opens its upload. The page refresh the save triggers
 * brings the new choice back through the settings context.
 */
export function ScheduleMediaCard({ lockBadge }: { lockBadge?: ReactNode }) {
  const t = useTranslations('schedules.messagePlan.media');
  const tSave = useTranslations('schedules.messagePlan.save');
  const locale = useLocale();
  const settings = useMessagePlanSettings();
  const { stage, editable } = settings;
  const media = stageMedia(settings);

  const saved = media?.saved ?? 'none';
  // The tab being looked at: a medium with no file yet is opened here before
  // anything is saved.
  const [shown, setShown] = React.useState<string>(saved);
  React.useEffect(() => setShown(saved), [saved]);

  const [files, setFiles] = React.useState<File[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [pending, setPending] = React.useState<{ name: string; size: number } | null>(null);
  const [rejected, setRejected] = React.useState<Rejected | null>(null);
  const [confirming, setConfirming] = React.useState<{ confirm: Confirm; run: () => void } | null>(
    null,
  );

  if (!media || !isAttachmentStage(stage)) return null;

  const run = async (save: Save) => {
    setBusy(true);
    const promise = save().then((result) => {
      if (!result.success) {
        throw new Error(
          result.code && result.code !== 'failed'
            ? tSave(`errors.${result.code}`)
            : t('saveFailed'),
        );
      }
    });
    toast.promise(promise, {
      loading: t('saving'),
      success: t('saved'),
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

  const withConfirm = (confirm: Confirm | null, action: () => void) => {
    if (confirm) setConfirming({ confirm, run: action });
    else action();
  };

  const choose = (next: string) => {
    setRejected(null);
    if (next === saved) {
      setShown(next);
      return;
    }
    withConfirm(media.pickConfirm(next), () => {
      setShown(next);
      // Saved now only when there is something to send; otherwise the upload saves it.
      const save = media.pick(next);
      if (save) void run(save);
    });
  };

  const choice = media.choices.find((candidate) => candidate.value === shown) ?? null;
  const medium = choice?.medium ?? null;

  const upload = async (next: File[]) => {
    setFiles(next);
    const file = next[0];
    if (!file || !choice || !medium) return;
    setRejected(null);
    setPending({ name: file.name, size: file.size });
    try {
      const result = await media.upload(medium, file);
      if (result.error || !result.url) {
        setRejected({ name: file.name, size: file.size, reason: 'failed' });
        return;
      }
      await run(media.saveUploaded(choice.value, result.url));
    } catch {
      setRejected({ name: file.name, size: file.size, reason: 'failed' });
    } finally {
      setPending(null);
      setFiles([]);
    }
  };

  const remove = () => {
    if (!choice) return;
    withConfirm(media.removeConfirm(choice.value), () => void run(media.remove(choice.value)));
  };

  const reject = (file: File) => {
    if (!medium) return;
    setFiles([]);
    setRejected({
      name: file.name,
      size: file.size,
      reason: file.size > MAX_BYTES[medium] ? 'tooLarge' : 'wrongType',
    });
  };

  const url = choice?.url ?? null;

  return (
    <SettingsCard title={t('cardTitle')} aside={!editable ? lockBadge : undefined}>
      <div
        role="radiogroup"
        aria-label={t('cardTitle')}
        className={cn('grid gap-2', media.choices.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}
      >
        {media.choices.map(({ value, icon: Icon }) => {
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
                'flex flex-col items-center gap-1 rounded-xl border-[1.5px] px-2 py-2.5 text-center text-xs font-semibold transition-colors',
                checked ? 'border-primary-strong bg-primary/5' : 'border-border',
                editable && !checked && 'hover:border-primary-strong/50 cursor-pointer',
              )}
            >
              <Icon size={18} className={checked ? 'text-primary-strong' : 'text-muted-foreground'} />
              {t(`options.${stage}.${value}`)}
            </button>
          );
        })}
      </div>

      {choice && medium && !choice.uploadable && (
        // A Follow-up's "invitation image": the Invitation's file, shown, not changed here.
        url ? (
          <div className="bg-muted/50 flex items-center gap-3 rounded-[14px] border p-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="size-12 shrink-0 rounded-[10px] object-cover" />
            <p className="text-muted-foreground text-xs">{t('eventImage')}</p>
          </div>
        ) : (
          <div className="border-warning/40 bg-warning/10 flex items-start gap-2.5 rounded-[14px] border p-3">
            <TriangleAlert className="text-warning-ink mt-0.5 size-4 shrink-0" />
            <p className="text-warning-ink text-xs">{t('eventImageMissing')}</p>
          </div>
        )
      )}

      {choice && medium && choice.uploadable && (
        <FileUpload
          key={choice.value}
          value={files}
          onValueChange={upload}
          onFileReject={reject}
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
                    onClick={remove}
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

      <p className="text-muted-foreground text-xs">{t(`help.${stage}`)}</p>

      <AlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
      >
        {confirming && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t(`${confirming.confirm.kind}.title`)}</AlertDialogTitle>
              <AlertDialogDescription>
                {t(`${confirming.confirm.kind}.description`, { count: confirming.confirm.count ?? 0 })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t(`${confirming.confirm.kind}.cancel`)}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  const action = confirming.run;
                  setConfirming(null);
                  action();
                }}
              >
                {t(`${confirming.confirm.kind}.confirm`)}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </SettingsCard>
  );
}
