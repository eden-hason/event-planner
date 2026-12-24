import type { RefObject } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { MomentsStyleId } from '../types';
import { MOMENTS_SAMPLES } from '../utils/samples';

interface SampleVideoProps {
  styleId: MomentsStyleId;
  label: string;
  /** Widths the slot takes, for the poster's `sizes` */
  sizes: string;
  /** Load the poster ahead of everything else on the page */
  priority?: boolean;
  /** Load the poster now rather than when it nears the viewport */
  eager?: boolean;
  /** Fade the video in over its poster rather than cut to it */
  fadeIn?: boolean;
  videoRef: RefObject<HTMLVideoElement>;
  /** The video has shown a frame, so it can cover the poster */
  isRevealed: boolean;
  onPlay: () => void;
  onPause: () => void;
  onPlaying: () => void;
}

/**
 * A style's sample video over its poster, filling a positioned 9:16 parent. The
 * poster is an image of its own rather than the `poster` attribute, so it is
 * optimised and can be prioritised; the video stays invisible until it has a
 * frame to show.
 */
export function SampleVideo({
  styleId,
  label,
  sizes,
  priority,
  eager,
  fadeIn,
  videoRef,
  isRevealed,
  ...events
}: SampleVideoProps) {
  const sample = MOMENTS_SAMPLES[styleId];
  return (
    <>
      <Image
        src={sample.poster}
        alt=""
        fill
        sizes={sizes}
        priority={priority}
        loading={eager && !priority ? 'eager' : undefined}
        className="object-cover"
      />
      <video
        ref={videoRef}
        src={sample.src}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        className={cn(
          'absolute inset-0 size-full object-cover',
          fadeIn && 'transition-opacity duration-500',
          !isRevealed && 'opacity-0',
        )}
        {...events}
      />
    </>
  );
}
