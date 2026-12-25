'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Film, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { MomentsVideoVersion } from '@/features/moments/types';
import {
  attachMomentsFile,
  createMomentsUpload,
  unpublishMomentsVideo,
} from '../actions/moments-videos';
import type { MomentsVideoFile } from '../types';
import { captureFinalFrame, putFile } from '../utils/moments-upload';
import { megabytes, MOMENTS_FILE_MAX_BYTES } from '../utils/moments-videos';

const VERSION_LABELS: Record<MomentsVideoVersion, string> = {
  music: 'עם מוזיקה',
  'no-music': 'בלי מוזיקה',
};

const UPLOAD_FAILED = 'ההעלאה לא הצליחה. נסו שוב';

/** What is wrong with a picked file, or null */
function refusal(file: File): string | null {
  if (file.type !== 'video/mp4') return 'אפשר להעלות רק קובץ MP4';
  if (file.size > MOMENTS_FILE_MAX_BYTES) return 'הקובץ גדול מ-50MB';
  return null;
}

interface MomentsVideoFileRowProps {
  videoId: string;
  version: MomentsVideoVersion;
  /** The uploaded file, or null while there is none */
  file: MomentsVideoFile | null;
  posterUrl: string | null;
  /** The couple is watching the current file, so replacing it needs a decision */
  isPublished: boolean;
}

/** One version of the video: a place to drop its file, then the file with a way to replace it */
export function MomentsVideoFileRow({
  videoId,
  version,
  file,
  posterUrl,
  isPublished,
}: MomentsVideoFileRowProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const isUploading = progress !== null;
  const label = VERSION_LABELS[version];

  const pick = () => input.current?.click();

  async function send(picked: File): Promise<string> {
    // The still first: a file the browser cannot read is refused before it uploads
    let still: Blob | null = null;
    if (version === 'music') {
      try {
        still = await captureFinalFrame(picked);
      } catch (error) {
        console.error('Reading the video failed:', error);
        throw new Error('הדפדפן לא מצליח לקרוא את הסרטון. נסו קובץ MP4 אחר');
      }
    }

    const [video, poster] = await Promise.all([
      createMomentsUpload(videoId, 'video'),
      still ? createMomentsUpload(videoId, 'poster') : null,
    ]);
    if (!video || (still && !poster)) throw new Error(UPLOAD_FAILED);

    try {
      await Promise.all([
        putFile(video.uploadUrl, picked, 'video/mp4', setProgress),
        still && poster ? putFile(poster.uploadUrl, still, 'image/jpeg') : null,
      ]);
    } catch (error) {
      console.error('Moments upload failed:', error);
      throw new Error(UPLOAD_FAILED);
    }

    const result = await attachMomentsFile(videoId, version, {
      video: video.path,
      poster: poster?.path,
    });
    if (!result.success) throw new Error(result.message);
    return result.message;
  }

  async function upload(picked: File) {
    const problem = refusal(picked);
    if (problem) {
      toast.error(problem);
      return;
    }
    setProgress(0);
    try {
      toast.success(await send(picked));
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : UPLOAD_FAILED);
    } finally {
      setProgress(null);
    }
  }

  async function returnToInProgress() {
    setIsAsking(false);
    // In the same tap: a browser opens the file picker only inside one
    pick();
    const result = await unpublishMomentsVideo(videoId);
    if (result.success) toast.success(result.message);
    else toast.error(result.message);
    router.refresh();
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="video/mp4"
        className="hidden"
        aria-label={`קובץ ${label}`}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          // So picking the same file again after a failure still counts as a change
          event.target.value = '';
          if (picked) void upload(picked);
        }}
      />
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border p-2.5">
          {posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a private file on a short-lived link
            <img src={posterUrl} alt="" className="h-[60px] w-[34px] shrink-0 rounded-md object-cover" />
          ) : (
            <span className="bg-muted text-muted-foreground flex h-[60px] w-[34px] shrink-0 items-center justify-center rounded-md">
              <Film className="size-4" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{label}</p>
            <p className="text-muted-foreground text-[13px]" aria-live="polite">
              {isUploading ? (
                `מעלים, ${progress}%`
              ) : (
                <>
                  הועלה{file.bytes !== null ? <>, <bdi>{megabytes(file.bytes)}</bdi></> : null}
                </>
              )}
            </p>
          </div>
          <Button
            type="button"
            variant="soft"
            className="h-11"
            disabled={isUploading}
            onClick={isPublished ? () => setIsAsking(true) : pick}
          >
            החלפה<span className="sr-only"> של הקובץ {label}</span>
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={pick}
          disabled={isUploading}
          className="hover:bg-accent focus-visible:outline-ring flex h-[82px] cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-dashed px-3.5 text-start outline-offset-2 transition-colors focus-visible:outline-2 disabled:cursor-default"
        >
          <Upload aria-hidden className="text-primary-strong size-6 shrink-0" strokeWidth={1.75} />
          <span className="flex flex-col">
            <span className="font-semibold">{label}</span>
            <span className="text-muted-foreground text-[13px]" aria-live="polite">
              {isUploading ? `מעלים, ${progress}%` : 'בחרו קובץ MP4, עד 50MB'}
            </span>
          </span>
        </button>
      )}

      <Dialog open={isAsking} onOpenChange={setIsAsking}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>החלפת הקובץ {label}</DialogTitle>
            <DialogDescription>
              הסרטון כבר פורסם. מה הזוג יראה עד שהקובץ החדש יעלה? הקישור לא משתנה
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              type="button"
              className="h-11"
              onClick={() => {
                setIsAsking(false);
                pick();
              }}
            >
              את הסרטון הנוכחי
            </Button>
            <Button type="button" variant="outline" className="h-11" onClick={returnToInProgress}>
              דף &quot;בהכנה&quot;, עד לפרסום מחדש
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
