'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { TriangleAlert } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import type { MomentsVideoFormValues } from '@/features/moments/schemas/video';
import { coupleMessage } from '@/features/moments/utils/video-messages';
import { formatPhone } from '@/lib/phone';
import { whatsappChatUrl } from '@/lib/whatsapp';
import {
  createMomentsVideo,
  publishMomentsVideo,
  setMomentsVideoLinkOn,
  updateMomentsVideo,
} from '../actions/moments-videos';
import type { MomentsVideoDetail } from '../types';
import { momentsVideoState } from '../utils/moments-videos';
import { MomentsStateBadge } from './moments-state-badge';
import { MomentsVideoFileRow } from './moments-video-file';
import { MomentsVideoForm } from './moments-video-form';
import { RetryButton } from './retry-button';
import { useControlAction } from './use-control-action';

const HEADER = 'flex items-center gap-3 border-b px-5 py-4 pe-12';
const TITLE = 'min-w-0 flex-1 truncate text-lg font-semibold tracking-tight';
const BODY = 'flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-4 text-sm';

/** The sheet of a video that does not exist yet: its details, and the link they make */
export function NewMomentsVideoSheet() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const create = (values: MomentsVideoFormValues) =>
    startTransition(async () => {
      const result = await createMomentsVideo(values);
      if (!result.success || !result.id) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      // Replace: going back should not lead to an empty form
      router.replace(`/admin/moments?video=${result.id}`, { scroll: false });
      router.refresh();
    });

  return (
    <>
      <div className={HEADER}>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <SheetTitle className={TITLE}>סרטון חדש</SheetTitle>
          <SheetDescription className="text-[13px]">
            הקישור נוצר מיד ומציג &quot;בהכנה&quot;. את הקבצים מעלים אחר כך
          </SheetDescription>
        </div>
      </div>
      <div className={BODY}>
        <MomentsVideoForm pending={pending} onSave={create} />
      </div>
    </>
  );
}

async function copyLink(link: string) {
  // Refused outside a secure context or without permission, and the Operator
  // must not go on believing the link was copied.
  try {
    await navigator.clipboard.writeText(link);
    toast.success('הקישור הועתק');
  } catch {
    toast.error('לא הצלחנו להעתיק את הקישור - אפשר לסמן ולהעתיק ידנית');
  }
}

/**
 * One Save the Date Video: the couple's link, the order's details, the two files,
 * and what to do with them. `ph-no-capture` keeps PostHog from recording the
 * link, which is the key to the couple's page.
 */
export function MomentsVideoSheet({ video }: { video: MomentsVideoDetail }) {
  const { pending, run } = useControlAction(() => {});
  const state = momentsVideoState(video);
  const isOff = state === 'off';
  const isPublished = video.publishedAt !== null;
  const hasBothFiles = video.music !== null && video.noMusic !== null;
  const messageUrl = whatsappChatUrl(
    video.phone,
    coupleMessage({ ...video, isReady: isPublished }, video.link),
  );

  return (
    <div className="ph-no-capture flex min-h-0 flex-1 flex-col">
      <div className={HEADER}>
        <SheetTitle className={TITLE}>
          <bdi dir="ltr">
            {video.brideName} &amp; {video.groomName}
          </bdi>
        </SheetTitle>
        <SheetDescription className="sr-only">פרטי הסרטון, הקבצים והקישור של הזוג</SheetDescription>
        <MomentsStateBadge state={state} />
      </div>

      <div className={BODY}>
        <div className="bg-muted flex items-center gap-2 rounded-xl py-1.5 ps-3.5 pe-1.5">
          <a
            href={video.link}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="min-w-0 flex-1 truncate text-right text-[13px] hover:underline"
          >
            {video.link.replace(/^https?:\/\//, '')}
          </a>
          <Button type="button" variant="outline" className="h-11" onClick={() => copyLink(video.link)}>
            העתקת הקישור
          </Button>
        </div>

        <MomentsVideoForm
          values={{
            brideName: video.brideName,
            groomName: video.groomName,
            weddingDate: video.weddingDate,
            style: video.style,
            phone: formatPhone(video.phone),
          }}
          pending={pending}
          onSave={(values) => run(() => updateMomentsVideo(video.id, values))}
        />

        <section className="flex flex-col gap-2.5">
          <h3 className="font-medium">קבצים</h3>
          <MomentsVideoFileRow
            videoId={video.id}
            version="music"
            file={video.music}
            posterUrl={video.posterUrl}
            isPublished={isPublished}
          />
          <MomentsVideoFileRow
            videoId={video.id}
            version="no-music"
            file={video.noMusic}
            posterUrl={video.posterUrl}
            isPublished={isPublished}
          />
        </section>
      </div>

      <div className="flex flex-col gap-2.5 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
        {!isPublished ? (
          <>
            {!hasBothFiles ? (
              <p className="text-muted-foreground text-[13px]">
                אפשר לפרסם אחרי שמעלים את שתי הגרסאות
              </p>
            ) : null}
            <Button
              type="button"
              className="h-12 text-base"
              disabled={!hasBothFiles || pending}
              onClick={() => run(() => publishMomentsVideo(video.id))}
            >
              פרסום הסרטון
            </Button>
          </>
        ) : null}
        <div className="grid grid-cols-2 gap-2.5">
          {/* A link that is off leads nowhere, so there is nothing to send */}
          <Button asChild={!isOff} type="button" variant="outline" className="h-11" disabled={isOff}>
            {isOff ? (
              'הודעה בוואטסאפ'
            ) : (
              <a href={messageUrl} target="_blank" rel="noopener noreferrer">
                הודעה בוואטסאפ
              </a>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            className={isOff ? 'h-11' : 'text-destructive hover:text-destructive h-11'}
            disabled={pending}
            onClick={() => run(() => setMomentsVideoLinkOn(video.id, isOff))}
          >
            {isOff ? 'הפעלת הקישור' : 'כיבוי הקישור'}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The sheet's other ending: there is no such video, or reading it failed */
export function MomentsVideoSheetError({ isMissing }: { isMissing: boolean }) {
  return (
    <>
      <div className={HEADER}>
        <TriangleAlert className="text-destructive size-[18px] shrink-0" />
        <SheetTitle className={TITLE}>{isMissing ? 'הסרטון לא נמצא' : 'הסרטון לא נטען'}</SheetTitle>
      </div>
      <div className="flex flex-1 flex-col items-start gap-3 px-5 py-6">
        <SheetDescription>
          {isMissing ? 'אין סרטון עם המזהה הזה' : 'משהו השתבש בטעינה. שום דבר לא נמחק'}
        </SheetDescription>
        {isMissing ? null : <RetryButton />}
      </div>
    </>
  );
}

export function MomentsVideoSheetSkeleton() {
  return (
    <>
      <div className={HEADER}>
        <SheetTitle className="sr-only">טוען סרטון</SheetTitle>
        <SheetDescription className="sr-only">טוען את פרטי הסרטון</SheetDescription>
        <Skeleton className="h-6 w-36" />
        <Skeleton className="ms-auto h-5 w-14 rounded-full" />
      </div>
      <div className={BODY}>
        <Skeleton className="h-14 rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
      </div>
    </>
  );
}
