'use client';

import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { MomentsStyle, MomentsStyleId } from '../types';
import {
  INITIAL_GALLERY,
  bringToCenter,
  slotOf,
  swipeTarget,
  type GallerySlot,
} from '../utils/gallery';
import { MOMENTS_STYLES } from '../utils/styles';
import { FAN_OUT } from './motion';
import { PlayButton, playLabel } from './play-button';
import { SampleVideo } from './sample-video';
import { useSampleVideo } from './use-sample-video';

const MOTION = 'duration-700 ease-[cubic-bezier(.22,.8,.24,1)]';

/** `--w` is a card's width and `--x` how far the side cards sit from the middle */
const SLOT_CLASSES: Record<GallerySlot, string> = {
  center: 'z-3 [transform:none] [box-shadow:0_30px_60px_rgb(12_7_17/0.14)]',
  right:
    'z-2 [transform:translateX(var(--x))_rotate(4deg)_scale(.7)] [box-shadow:0_12px_28px_rgb(12_7_17/0.08)] hover:[transform:translateX(var(--x))_rotate(2deg)_scale(.74)]',
  left: 'z-2 [transform:translateX(calc(var(--x)*-1))_rotate(-4deg)_scale(.7)] [box-shadow:0_12px_28px_rgb(12_7_17/0.08)] hover:[transform:translateX(calc(var(--x)*-1))_rotate(-2deg)_scale(.74)]',
};

interface GalleryCardProps {
  style: MomentsStyle;
  slot: GallerySlot;
  /** Crossing from side to side, so it passes behind the others */
  isCrossing: boolean;
  isLead: boolean;
  autoplay: boolean;
  onFirstPlay?: () => void;
  onCenter: () => void;
  /** Lets a swipe on the gallery play this video inside the same gesture */
  registerPlay: (play: () => void) => void;
}

function GalleryCard({
  style,
  slot,
  isCrossing,
  isLead,
  autoplay,
  onFirstPlay,
  onCenter,
  registerPlay,
}: GalleryCardProps) {
  const { isPlaying, play, toggle, videoProps } = useSampleVideo({ autoplay, onFirstPlay });
  const isCenter = slot === 'center';

  return (
    <div
      ref={(node) => {
        if (node) registerPlay(play);
      }}
      className={cn(
        'absolute top-0 left-[calc(50%-var(--w)/2)] aspect-[9/16] w-(--w) overflow-hidden rounded-[36px] border-8 border-card bg-primary-tint transition-[transform,box-shadow]',
        MOTION,
        FAN_OUT,
        SLOT_CLASSES[slot],
        isCrossing && !isCenter && 'z-1',
      )}
      // The side cards follow the lead out from behind it. Tied to the card, not
      // its slot: a delay that changed later would replay the entrance.
      style={{ animationDelay: isLead ? '250ms' : '500ms' }}
    >
      <SampleVideo
        styleId={style.id}
        label={`דוגמה: סרטון Save the Date בסגנון ${style.name}`}
        sizes="(max-width: 760px) 226px, 316px"
        priority={isLead}
        eager
        {...videoProps}
      />
      {/* The whole card is a button. In the centre it repeats the play button,
          so the keyboard skips it there. */}
      <button
        type="button"
        onClick={isCenter ? toggle : onCenter}
        aria-label={isCenter ? playLabel(isPlaying) : `הצגת הסגנון ${style.name} במרכז`}
        tabIndex={isCenter ? -1 : 0}
        className="absolute inset-0 size-full cursor-pointer rounded-[28px] -outline-offset-6 focus-visible:outline-2 focus-visible:outline-ring"
      />
      <PlayButton
        isPlaying={isPlaying}
        onClick={toggle}
        className={cn(
          'origin-bottom-left transition-transform',
          MOTION,
          // Undoes the card's own scale, so the button stays one size.
          !isCenter && 'scale-[1.43] max-[761px]:invisible',
        )}
      />
    </div>
  );
}

/**
 * The hero's three sample videos on a ring. Beach loads and plays first; the
 * side ones stay posters until it is actually playing, or until they are asked
 * for.
 */
export function HeroGallery() {
  const [gallery, setGallery] = useState(INITIAL_GALLERY);
  const [isLeadPlaying, setIsLeadPlaying] = useState(false);
  const plays = useRef(new Map<MomentsStyleId, () => void>());
  const touchStartX = useRef(0);

  const center = (id: MomentsStyleId) => {
    if (id === gallery.center) return;
    setGallery(bringToCenter(gallery, id));
    plays.current.get(id)?.();
  };

  return (
    <div
      role="group"
      aria-label="דוגמאות לסרטונים"
      onTouchStart={(event) => {
        touchStartX.current = event.changedTouches[0].clientX;
      }}
      onTouchEnd={(event) => {
        const target = swipeTarget(
          gallery.center,
          event.changedTouches[0].clientX - touchStartX.current,
        );
        if (target) center(target);
      }}
      // Runs to the screen's edges, so side cards are never cut short of them.
      className="relative -mx-6 h-[calc(var(--w)*16/9)] touch-pan-y overflow-x-clip [--w:316px] [--x:296px] max-[761px]:[--w:226px] max-[761px]:[--x:158px]"
    >
      {MOMENTS_STYLES.map((style) => {
        const isLead = style.id === INITIAL_GALLERY.center;
        return (
          <GalleryCard
            key={style.id}
            style={style}
            slot={slotOf(gallery, style.id)}
            isCrossing={gallery.crossing === style.id}
            isLead={isLead}
            autoplay={isLead || isLeadPlaying}
            onFirstPlay={isLead ? () => setIsLeadPlaying(true) : undefined}
            onCenter={() => center(style.id)}
            registerPlay={(play) => plays.current.set(style.id, play)}
          />
        );
      })}
    </div>
  );
}
