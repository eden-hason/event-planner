import Image, { type StaticImageData } from 'next/image';
import { cn } from '@/lib/utils';
import type { MomentsVideoPage } from '../types';
import { MOMENTS_SAMPLES } from '../utils/samples';
import { VideoInProgress } from './video-in-progress';
import { VideoLinkInactive } from './video-link-inactive';
import { VideoReady } from './video-ready';

/** A still blurred past recognition behind the page, darkened so text reads on it */
function Backdrop({ src, className }: { src: StaticImageData | string; className?: string }) {
  return (
    <div aria-hidden className={cn('fixed inset-0 overflow-hidden', className)}>
      <Image
        src={src}
        alt=""
        fill
        unoptimized={typeof src === 'string'}
        sizes="(max-width: 760px) 226px, 316px"
        className="scale-125 object-cover blur-[26px] lg:blur-[60px]"
      />
      <div className="absolute inset-0 bg-(--palette-plum-950)/60 lg:bg-(--palette-plum-950)/75" />
    </div>
  );
}

/**
 * The private page a couple gets after buying a Save the Date Video: in
 * progress until it is published, and their download page from then on. Null is
 * a link that is wrong or turned off.
 */
export function VideoPage({ video }: { video: MomentsVideoPage | null }) {
  return (
    // `dark` on the page itself: it is always dark, whatever the visitor's theme.
    // data-ui-scale: the design's sizes are exact, so the app's own scale is off.
    <div
      dir="rtl"
      data-ui-scale="1"
      className="dark relative min-h-dvh bg-background font-heebo text-foreground scheme-dark"
    >
      {video?.state === 'in-progress' ? (
        <Backdrop src={MOMENTS_SAMPLES[video.style].poster} />
      ) : null}
      {/* On a phone the video itself fills the width, with nothing around it */}
      {video?.state === 'ready' ? (
        <Backdrop src={video.posterUrl} className="max-lg:hidden" />
      ) : null}
      {video === null ? <VideoLinkInactive /> : null}
      {video?.state === 'in-progress' ? <VideoInProgress video={video} /> : null}
      {video?.state === 'ready' ? <VideoReady video={video} /> : null}
    </div>
  );
}
