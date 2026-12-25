'use client';

import type { ReactNode } from 'react';
import { IconDownload, IconLoader2 } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { DownloadDevice } from '../utils/device';
import type { useVideoDownload } from './use-video-download';

/** What to expect after the tap, which differs by device */
const DONE_HINT: Record<DownloadDevice, string> = {
  // Word for word what Apple calls it in the share sheet
  ios: 'בתפריט שנפתח, בחרו "שמירת וידאו"',
  android: 'הסרטון נשמר בטלפון',
  desktop: 'הקובץ נשמר בתיקיית ההורדות',
};

interface VideoDownloadButtonProps {
  download: ReturnType<typeof useVideoDownload>;
  label: string;
  /** The line under the button until it is pressed */
  hint: string;
  /** Kululu's WhatsApp, offered once a download has failed twice */
  helpUrl: string;
  isMain?: boolean;
}

/** A download button with the line under it, which reports how the download goes */
export function VideoDownloadButton({
  download: { status, failures, device, start },
  label,
  hint,
  helpUrl,
  isMain,
}: VideoDownloadButtonProps) {
  const isPreparing = status === 'preparing';

  let message: ReactNode = hint;
  if (status === 'tap-again') message = 'הסרטון מוכן, לחצו שוב כדי לשמור אותו';
  else if (status === 'done') message = DONE_HINT[device];
  else if (status === 'failed') {
    message = (
      <>
        ההורדה לא הצליחה, נסו שוב
        {failures > 1 ? (
          <>
            {' או '}
            <a href={helpUrl} target="_blank" rel="noopener" className="text-primary underline">
              כתבו לנו בוואטסאפ
            </a>
          </>
        ) : null}
      </>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 lg:gap-2.5">
      <Button
        type="button"
        variant={isMain ? 'default' : 'outline'}
        onClick={start}
        aria-disabled={isPreparing}
        className={cn(
          'w-full gap-2.5 rounded-full lg:h-[60px] lg:text-lg',
          isMain
            ? 'h-14 text-lg font-medium'
            : 'h-[52px] border-(--palette-plum-600) bg-transparent text-[17px] font-normal dark:bg-transparent lg:border-white/50',
        )}
      >
        {isPreparing ? (
          <IconLoader2 aria-hidden className="size-[22px] animate-spin" stroke={1.8} />
        ) : isMain ? (
          <IconDownload aria-hidden className="size-[22px]" stroke={1.8} />
        ) : null}
        {isPreparing ? 'מכינים את הסרטון' : label}
      </Button>
      <p
        aria-live="polite"
        className="text-center text-[15px] leading-[22px] text-balance text-(--palette-plum-300)"
      >
        {message}
      </p>
    </div>
  );
}
