'use client';

import type { MomentsVideoPage } from '../types';
import { KULULU_DISCOUNT } from '../utils/styles';
import { videoWhatsAppUrl } from '../utils/video-messages';
import { fitFontSize, videoFileName } from '../utils/video-names';
import { useVideoDownload } from './use-video-download';
import { VideoDownloadButton } from './video-download-button';
import { VideoPageHeader } from './video-page-header';
import { VideoStage } from './video-stage';

type ReadyVideo = Extract<MomentsVideoPage, { state: 'ready' }>;

const LINK = 'inline-block py-2.5 text-primary underline';

/**
 * The finished video, with its downloads. On a phone the video fills the width
 * and stops short of the screen's end, however small the screen, so that the
 * names and the main button under it are always on the first screen.
 */
export function VideoReady({ video }: { video: ReadyVideo }) {
  const { brideName, groomName, code } = video;
  const names = `${brideName} & ${groomName}`;
  const withMusic = useVideoDownload({
    code,
    version: 'music',
    fileName: videoFileName(brideName, groomName, 'music'),
  });
  const noMusic = useVideoDownload({
    code,
    version: 'no-music',
    fileName: videoFileName(brideName, groomName, 'no-music'),
  });
  const helpUrl = videoWhatsAppUrl('download', names);
  const discountUrl = videoWhatsAppUrl('discount', names);

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col lg:max-w-none lg:flex-row lg:justify-center">
      <div className="contents lg:flex lg:max-w-[796px] lg:min-w-0 lg:flex-1 lg:flex-col lg:px-16 lg:py-8">
        <VideoPageHeader names={names} className="absolute inset-x-0 top-0 z-10 lg:static" />

        <main className="@container relative z-10 order-2 flex flex-1 flex-col items-center rounded-t-[30px] bg-background px-6 pt-6 pb-[calc(env(safe-area-inset-bottom)+16px)] lg:order-none lg:items-stretch lg:bg-transparent lg:p-0">
          <div className="w-full lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:py-10">
            <p className="text-center text-base leading-[22px] font-medium text-primary lg:mb-1.5 lg:text-start lg:text-[22px] lg:leading-[30px]">
              הסרטון שלכם מוכן
            </p>
            {/* One line on a phone, a line for each name beside the video */}
            <h1
              dir="ltr"
              style={
                {
                  '--one-line': fitFontSize([names], 24, 38),
                  '--two-lines': fitFontSize([brideName, `& ${groomName}`], 48, 128),
                } as React.CSSProperties
              }
              className="mb-4 text-center text-[length:var(--one-line)] leading-[1.2] font-light tracking-[-0.02em] wrap-break-word lg:mb-12 lg:text-right lg:text-[length:var(--two-lines)] lg:leading-[0.98] lg:font-extralight lg:tracking-[-0.04em]"
            >
              {brideName} <br className="max-lg:hidden" />
              {`& ${groomName}`}
            </h1>
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
              <VideoDownloadButton
                download={withMusic}
                label="הורדת הסרטון"
                hint="עם מוזיקה, מוכן לשליחה בוואטסאפ"
                helpUrl={helpUrl}
                isMain
              />
              <VideoDownloadButton
                download={noMusic}
                label="הורדה בלי מוזיקה"
                hint="כדי להוסיף שיר משלכם באינסטגרם או בטיקטוק"
                helpUrl={helpUrl}
              />
            </div>
          </div>

          {/* A card under the buttons on a phone, a quiet line at the foot of a wide screen */}
          {video.hasDiscount ? (
            <footer className="w-full lg:border-t lg:border-white/25 lg:pt-[18px]">
              <section className="mt-6 rounded-[24px] bg-(--palette-plum-800) p-5 lg:hidden">
                <h2 className="text-lg leading-[25px] font-medium">
                  {KULULU_DISCOUNT} הנחה על ניהול האירוע ב־Kululu
                </h2>
                <p className="mt-0.5 mb-3.5 text-[15px] leading-[22px] text-(--palette-plum-300)">
                  אישורי הגעה, סידורי הושבה ומתנות
                </p>
                <a
                  href={discountUrl}
                  target="_blank"
                  rel="noopener"
                  className="flex h-[46px] items-center justify-center rounded-full bg-(--palette-plum-700) text-base font-medium"
                >
                  למימוש ההנחה בוואטסאפ
                </a>
              </section>
              <p className="max-lg:hidden">
                {KULULU_DISCOUNT} הנחה על ניהול האירוע ב־Kululu.{' '}
                <a href={discountUrl} target="_blank" rel="noopener" className={LINK}>
                  למימוש בוואטסאפ
                </a>
              </p>
            </footer>
          ) : null}
        </main>
      </div>

      <VideoStage
        videoUrl={video.videoUrl}
        posterUrl={video.posterUrl}
        label={`הסרטון של ${brideName} ו-${groomName}`}
        onFirstPlay={withMusic.prepare}
        // 176px is the panel down to the end of its main button. The video runs
        // on behind the panel's rounded corners, so it is not clipped here.
        className="order-1 h-[min(153vw,736px,calc(100svh-176px))] min-h-[240px] lg:order-none lg:aspect-[9/16] lg:h-[min(100dvh,860px)] lg:shrink-0 lg:self-center"
      />
    </div>
  );
}
