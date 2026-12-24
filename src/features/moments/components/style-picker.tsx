'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  IconCalendarHeart,
  IconDeviceMobile,
  IconMaximize,
  IconMusic,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { MomentsStyle } from '../types';
import { MOMENTS_SAMPLES } from '../utils/samples';
import { MOMENTS_PRICE, MOMENTS_STYLES } from '../utils/styles';
import { FullScreenVideo } from './full-screen-video';
import { CROSS_FADE } from './motion';
import { PlayButton } from './play-button';
import { SampleVideo } from './sample-video';
import { useStyleSelection } from './style-context';
import { useSampleVideo } from './use-sample-video';

const VIDEO_SIZES = '320px';

interface StyleVideoLayerProps {
  style: MomentsStyle;
  /** Replaces another style's video, so it fades in over it */
  isEntering: boolean;
  /** Being covered by a newer layer */
  isLeaving: boolean;
  /** Hidden behind the full-screen video, so it need not play */
  isCovered: boolean;
  onEntered: () => void;
}

/** One style's video. Loads only as the section nears the viewport */
function StyleVideoLayer({
  style,
  isEntering,
  isLeaving,
  isCovered,
  onEntered,
}: StyleVideoLayerProps) {
  const { isPlaying, isBlocked, play, videoProps } = useSampleVideo({
    autoplay: !isCovered,
    margin: '200px 0px',
  });
  return (
    <div
      inert={isLeaving}
      onAnimationEnd={onEntered}
      className={cn('absolute inset-0', isEntering && CROSS_FADE)}
    >
      <SampleVideo
        styleId={style.id}
        label={`דוגמה: סגנון ${style.name}`}
        sizes={VIDEO_SIZES}
        eager={isEntering}
        fadeIn
        {...videoProps}
      />
      {/* Plays by itself; the button is for when the browser would not let it */}
      {isBlocked ? <PlayButton isPlaying={isPlaying} onClick={play} /> : null}
    </div>
  );
}

/**
 * The chosen style's video. A new choice is stacked over the old one, which
 * stays until it is fully covered, so the frame is never empty in between.
 */
function SelectedStyleVideo({ style }: { style: MomentsStyle }) {
  // Keyed by a counter, not the style: going back to a style mid-fade is a new layer.
  const [layers, setLayers] = useState([{ key: 0, style }]);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const top = layers[layers.length - 1];
  if (top.style.id !== style.id) setLayers([...layers, { key: top.key + 1, style }]);

  return (
    <div className="group relative aspect-[9/16] w-[320px] max-w-full flex-[0_1_320px] overflow-hidden rounded-[24px] bg-primary-tint">
      {/* Fetches every poster as the section nears, so a new layer has its own to fade in */}
      {MOMENTS_STYLES.map(({ id }) => (
        <Image
          key={id}
          src={MOMENTS_SAMPLES[id].poster}
          alt=""
          fill
          sizes={VIDEO_SIZES}
          className="object-cover opacity-0"
        />
      ))}
      {layers.map((layer) => (
        <StyleVideoLayer
          key={layer.key}
          style={layer.style}
          isEntering={layer.key > 0}
          isLeaving={layer.key !== top.key}
          isCovered={isFullScreen}
          onEntered={() => setLayers((current) => current.filter(({ key }) => key >= layer.key))}
        />
      ))}
      <button
        type="button"
        onClick={() => setIsFullScreen(true)}
        className={cn(
          'absolute start-3 bottom-3 flex h-12 cursor-pointer items-center gap-2 rounded-full bg-card/90 px-4 text-[15px] font-medium text-foreground outline-offset-2 transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-ring',
          // With a mouse it shows on hover or keyboard focus; on touch it always shows
          '[@media(hover:hover)]:[.group:not(:hover)_&:not(:focus-visible)]:opacity-0',
        )}
      >
        <IconMaximize aria-hidden className="size-5" stroke={1.75} />
        לצפייה עם מוזיקה
      </button>
      <FullScreenVideo style={style} isOpen={isFullScreen} onOpenChange={setIsFullScreen} />
    </div>
  );
}

export function StylePicker() {
  const { style, selectStyle } = useStyleSelection();

  return (
    <>
      <div role="group" aria-label="סגנונות" className="mb-10 flex flex-wrap gap-2.5">
        {MOMENTS_STYLES.map((option) => {
          const isSelected = option.id === style.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => selectStyle(option.id)}
              className={cn(
                'min-h-12 cursor-pointer rounded-full border px-6 py-3 text-base font-medium outline-offset-2 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-ring',
                isSelected
                  ? 'border-primary-strong bg-primary-tint text-primary-strong'
                  : 'border-border bg-card text-foreground',
              )}
            >
              {option.name}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-12 rounded-[32px] bg-app-shell p-[clamp(24px,4vw,48px)]">
        <SelectedStyleVideo style={style} />
        <div className="flex-[1_1_360px]">
          {/* All in one grid cell: they cross-fade, and the tallest keeps what follows in place */}
          <div className="mb-7 grid">
            {MOMENTS_STYLES.map((option) => (
              <div
                key={option.id}
                className={cn(
                  'col-start-1 row-start-1 transition-[opacity,translate,visibility] ease-out',
                  option.id === style.id
                    ? 'delay-150 duration-500'
                    : 'invisible translate-y-3 opacity-0 duration-200',
                )}
              >
                <h3 className="mb-4 text-[44px] font-light">{option.name}</h3>
                <p className="text-[19px] leading-[1.6] text-muted-foreground">
                  {option.description}
                </p>
              </div>
            ))}
          </div>
          <ul className="mb-8 flex flex-col gap-2.5 text-[17px]">
            <li className="flex items-center gap-2.5">
              <IconDeviceMobile aria-hidden className="size-[22px] shrink-0 text-primary-strong" stroke={1.5} />
              {style.seconds} שניות, אנכי
            </li>
            <li className="flex items-center gap-2.5">
              <IconMusic aria-hidden className="size-[22px] shrink-0 text-primary-strong" stroke={1.5} />
              שתי גרסאות: עם מוזיקת רקע ובלי
            </li>
            <li className="flex items-center gap-2.5">
              <IconCalendarHeart aria-hidden className="size-[22px] shrink-0 text-primary-strong" stroke={1.5} />
              השמות והתאריך שלכם
            </li>
          </ul>
          <Button asChild className="h-auto rounded-full px-7 py-4 text-[17px]">
            <a href="#order">להזמין בסגנון הזה · {MOMENTS_PRICE}</a>
          </Button>
        </div>
      </div>
    </>
  );
}
