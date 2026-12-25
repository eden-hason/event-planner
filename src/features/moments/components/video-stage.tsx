'use client';

import { useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { IconVolume, IconVolumeOff } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { FullScreenVideo } from './full-screen-video';
import { PlayButton } from './play-button';
import { useSampleVideo } from './use-sample-video';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Null on the server, where it is not known yet */
function usePrefersReducedMotion(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    subscribeToMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => null,
  );
}

interface VideoStageProps {
  videoUrl: string;
  posterUrl: string;
  label: string;
  /** The video is showing, so the connection is free for the download */
  onFirstPlay: () => void;
  className?: string;
}

/**
 * The couple's video, looping silently over its still. Fills a positioned
 * parent and crops evenly from both ends, which keeps the names in the middle
 * in view. A tap opens it whole, full screen and with its music.
 */
export function VideoStage({
  videoUrl,
  posterUrl,
  label,
  onFirstPlay,
  className,
}: VideoStageProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);
  const { isPlaying, isBlocked, play, videoProps } = useSampleVideo({
    autoplay: prefersReducedMotion === false,
    onFirstPlay,
  });
  const { videoRef, isRevealed, ...events } = videoProps;

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    const turnOn = video.muted;
    // Starts it muted, as a browser requires; the sound comes on inside the same tap
    if (video.paused) play();
    video.muted = !turnOn;
  };

  return (
    <div className={cn('relative', className)}>
      <div className="absolute inset-x-0 top-0 -bottom-[30px] lg:bottom-0">
        <Image src={posterUrl} alt="" fill unoptimized priority className="object-cover" />
        {hasFailed ? null : (
          <video
            ref={videoRef}
            src={videoUrl}
            muted
            loop
            playsInline
            preload="none"
            aria-label={label}
            onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
            onError={() => setHasFailed(true)}
            className={cn(
              'absolute inset-0 size-full object-cover transition-opacity duration-500',
              !isRevealed && 'opacity-0',
            )}
            {...events}
          />
        )}
      </div>
      {hasFailed ? null : (
        <>
          <button
            type="button"
            aria-label="הצגת הסרטון במסך מלא"
            onClick={() => {
              videoRef.current?.pause();
              setIsOpen(true);
            }}
            className="absolute inset-0 size-full cursor-pointer -outline-offset-6 focus-visible:outline-2 focus-visible:outline-white"
          />
          {!isPlaying && !isOpen && (isBlocked || prefersReducedMotion) ? (
            <PlayButton
              isPlaying={false}
              onClick={play}
              className="inset-0 m-auto size-16 bg-black/70 text-white"
            />
          ) : null}
          <button
            type="button"
            onClick={toggleSound}
            className="absolute bottom-5 left-1/2 flex h-[46px] -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full bg-(--palette-plum-950)/75 px-[18px] text-base font-medium whitespace-nowrap text-white outline-offset-2 focus-visible:outline-2 focus-visible:outline-white lg:bottom-8 lg:h-12 lg:px-[22px]"
          >
            {isMuted ? (
              <IconVolume aria-hidden className="size-5" stroke={1.75} />
            ) : (
              <IconVolumeOff aria-hidden className="size-5" stroke={1.75} />
            )}
            {isMuted ? 'עם מוזיקה' : 'השתקה'}
          </button>
          <FullScreenVideo
            video={{ title: label, label, poster: posterUrl, src: videoUrl }}
            isOpen={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              if (!open && !prefersReducedMotion) play();
            }}
          />
        </>
      )}
    </div>
  );
}
