import { AutoRefresh } from '@/components/auto-refresh';
import { Button } from '@/components/ui/button';
import type { MomentsVideoPage } from '../types';
import { getMomentsStyle } from '../utils/styles';
import { videoWhatsAppUrl } from '../utils/video-messages';
import { fitFontSize } from '../utils/video-names';
import { formatWeddingDate } from '../utils/wedding-date';
import { VideoPageHeader } from './video-page-header';

type VideoInProgressProps = { video: Extract<MomentsVideoPage, { state: 'in-progress' }> };

/**
 * What the couple sees from payment until the video is published. The names,
 * date and style are there so a mistake is caught before the video is made.
 */
export function VideoInProgress({ video }: VideoInProgressProps) {
  const { brideName, groomName } = video;
  const names = `${brideName} & ${groomName}`;

  return (
    <div className="relative flex min-h-dvh flex-col">
      {/* Turns into the ready page by itself */}
      <AutoRefresh />
      <VideoPageHeader names={names} className="lg:px-16 lg:py-8" />
      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col text-center lg:max-w-[560px] lg:pb-8">
        <div className="@container flex flex-1 flex-col items-center justify-center px-6 py-8">
          <p className="mb-1.5 text-[19px] leading-7 font-medium">הסרטון שלכם בהכנה</p>
          <h1
            dir="ltr"
            style={{ fontSize: fitFontSize([brideName, `& ${groomName}`], 32, 72) }}
            className="w-full leading-[1.03] font-extralight tracking-[-0.03em] wrap-break-word"
          >
            {brideName}
            <br />
            {`& ${groomName}`}
          </h1>
          <p dir="ltr" className="mt-4 text-xl">
            {formatWeddingDate(video.weddingDate)}
          </p>
          <p className="mt-7 rounded-full bg-primary px-[22px] py-3 text-lg leading-[26px] font-medium text-primary-foreground">
            {video.isPromisedToday ? 'יהיה מוכן עוד היום' : 'עובדים על הסרטון שלכם'}
          </p>
        </div>
        <div className="rounded-t-[30px] bg-background px-6 pt-6 pb-[calc(env(safe-area-inset-bottom)+28px)] lg:rounded-[30px] lg:pb-6">
          <p className="mx-auto max-w-[310px] text-[17px] leading-[27px] text-pretty lg:max-w-[400px]">
            נשלח לכם הודעה בוואטסאפ ברגע שהסרטון מוכן, והוא יחכה לכם כאן, בקישור הזה
          </p>
          <p className="mt-3.5 text-[15px] leading-[22px] text-(--palette-plum-300)">
            הסגנון שבחרתם: {getMomentsStyle(video.style).name}. הרקע הוא דוגמה לסגנון
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-5 h-[52px] w-full rounded-full border-(--palette-plum-600) bg-transparent text-[17px] font-normal dark:bg-transparent"
          >
            <a href={videoWhatsAppUrl('correction', names)} target="_blank" rel="noopener">
              משהו לא מדויק? כתבו לנו
            </a>
          </Button>
        </div>
      </main>
    </div>
  );
}
