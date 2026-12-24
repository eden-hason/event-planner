'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { IconVolume, IconVolumeOff, IconX } from '@tabler/icons-react';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { MomentsStyle } from '../types';
import { MOMENTS_SAMPLES } from '../utils/samples';
import { PlayButton } from './play-button';
import { isRefusal } from './use-sample-video';

const CONTROL =
  'flex size-12 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white outline-offset-2 focus-visible:outline-2 focus-visible:outline-white';

function Player({ style }: { style: MomentsStyle }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const sample = MOMENTS_SAMPLES[style.id];

  /** With its music if the browser allows it, silent if not */
  const start = useCallback(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = false;
    video.play().catch((error: unknown) => {
      if (!isRefusal(error)) return;
      video.muted = true;
      video.play().catch((again: unknown) => {
        if (isRefusal(again)) setIsBlocked(true);
      });
    });
  }, []);

  // A layout effect still runs inside the tap that opened the player, which is
  // what lets a browser play sound.
  useLayoutEffect(start, [start]);

  const toggleSound = () => {
    if (ref.current) ref.current.muted = !ref.current.muted;
  };

  return (
    <>
      {/* As large as fits the screen whole, whichever side runs out first */}
      <div className="relative aspect-[9/16] w-[min(100vw,56.25dvh)]">
        <Image
          src={sample.poster}
          alt=""
          fill
          // On phones the hero's size, so its poster is reused from the cache
          sizes="(max-width: 760px) 226px, 57vh"
          loading="eager"
          className="object-cover"
        />
        <video
          ref={ref}
          src={sample.fullScreenSrc}
          loop
          playsInline
          aria-label={`דוגמה: סגנון ${style.name}`}
          onPlaying={() => {
            setIsBlocked(false);
            setIsRevealed(true);
          }}
          onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-500',
            !isRevealed && 'opacity-0',
          )}
        />
        {isBlocked ? <PlayButton isPlaying={false} onClick={start} /> : null}
      </div>
      <div className="absolute end-3 top-[calc(env(safe-area-inset-top)+12px)] flex flex-row-reverse gap-2">
        <DialogClose aria-label="סגירה" className={CONTROL}>
          <IconX aria-hidden className="size-6" />
        </DialogClose>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={isMuted ? 'הפעלת המוזיקה' : 'השתקת המוזיקה'}
          className={CONTROL}
        >
          {isMuted ? (
            <IconVolumeOff aria-hidden className="size-6" />
          ) : (
            <IconVolume aria-hidden className="size-6" />
          )}
        </button>
      </div>
    </>
  );
}

interface FullScreenVideoProps {
  style: MomentsStyle;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/**
 * A style's video over the whole page, the one place it plays with its music.
 * Our own layer rather than the browser's full screen, which iPhones and in-app
 * browsers (Instagram, WhatsApp) support only in part and with different
 * controls each.
 */
export function FullScreenVideo({ style, isOpen, onOpenChange }: FullScreenVideoProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-0 left-0 h-dvh max-w-none translate-x-0 translate-y-0 place-items-center gap-0 rounded-none border-0 bg-black p-0 duration-300 sm:max-w-none"
      >
        <DialogTitle className="sr-only">{style.name}</DialogTitle>
        <Player style={style} />
      </DialogContent>
    </Dialog>
  );
}
