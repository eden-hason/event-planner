'use client';

import { useEffect, useRef, useState } from 'react';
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
import { PlayIcon, playLabel } from './play-button';
import { SampleVideo } from './sample-video';
import { useSampleVideo } from './use-sample-video';

const MOTION = 'duration-700 ease-[cubic-bezier(.22,.8,.24,1)]';

/** How long the play/pause sign stays after a click, in milliseconds */
const SIGN_MS = 3000;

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
  const { isPlaying, isBlocked, play, toggle, videoProps } = useSampleVideo({ autoplay, onFirstPlay });
  const isCenter = slot === 'center';

  const [isSignShown, setIsSignShown] = useState(false);
  const signTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(signTimer.current), []);

  const toggleWithSign = () => {
    toggle();
    setIsSignShown(true);
    clearTimeout(signTimer.current);
    signTimer.current = setTimeout(() => setIsSignShown(false), SIGN_MS);
  };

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
        isCrossing && 'z-1',
      )}
      // The side cards follow the lead out from behind it. Tied to the card, not
      // its slot: a delay that changed later would replay the entrance.
      style={{ animationDelay: isLead ? '250ms' : '500ms' }}
    >
      <SampleVideo
        styleId={style.id}
        label={`דוגמה: סרטון Save the Date בסגנון ${style.name}`}
        priority={isLead}
        eager
        {...videoProps}
      />
      {/* The whole card is a button: it plays or pauses the centre video, and
          brings a side one to the centre. */}
      <button
        type="button"
        onClick={isCenter ? toggleWithSign : onCenter}
        aria-label={isCenter ? playLabel(isPlaying) : `הצגת הסגנון ${style.name} במרכז`}
        className="absolute inset-0 size-full cursor-pointer rounded-[28px] -outline-offset-6 focus-visible:outline-2 focus-visible:outline-ring"
      />
      {/* Shows what the next click does: for a moment after each one, and for as
          long as the browser refuses to autoplay, when a still would give no sign
          it is a video. Clicks go through it to the card. */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full bg-card/90 text-foreground transition-opacity duration-300',
          !(isCenter && (isSignShown || isBlocked)) && 'opacity-0',
        )}
      >
        <PlayIcon isPlaying={isPlaying} className="size-7" />
      </span>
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
