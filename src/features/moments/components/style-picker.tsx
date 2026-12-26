'use client';

import { useState } from 'react';
import {
  IconCheck,
  IconClock,
  IconDeviceMobile,
  IconMusic,
  IconTag,
  IconVolume,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { MomentsStyle } from '../types';
import { MOMENTS_SAMPLES } from '../utils/samples';
import { MOMENTS_STYLES } from '../utils/styles';
import { FullScreenVideo } from './full-screen-video';
import { MomentsPrice } from './moments-price';
import { SampleVideo } from './sample-video';
import { useStyleSelection } from './style-context';
import { useSampleVideo } from './use-sample-video';

const FACT_ICON = 'size-[22px] shrink-0 text-primary-strong';

/** What is the same in every style, said once rather than on each card */
function SharedFacts() {
  return (
    <ul className="mb-10 flex flex-wrap gap-x-8 gap-y-3 text-[17px]">
      <li className="flex items-center gap-2.5">
        <IconTag aria-hidden className={FACT_ICON} stroke={1.5} />
        <span>
          <MomentsPrice /> לכל סגנון
        </span>
      </li>
      <li className="flex items-center gap-2.5">
        <IconMusic aria-hidden className={FACT_ICON} stroke={1.5} />
        שתי גרסאות: עם מוזיקת רקע ובלי
      </li>
      <li className="flex items-center gap-2.5">
        <IconDeviceMobile aria-hidden className={FACT_ICON} stroke={1.5} />
        סרטון אנכי, מותאם לטלפון
      </li>
    </ul>
  );
}

interface StyleVideoProps {
  style: MomentsStyle;
  /** Some style is open full screen, which hides this one, so it need not play */
  isCovered: boolean;
  onOpen: () => void;
}

/**
 * A style's video, playing silently. All of it opens the full-screen player,
 * which is also the way to play it where the browser refused to autoplay.
 */
function StyleVideo({ style, isCovered, onOpen }: StyleVideoProps) {
  const { videoProps } = useSampleVideo({ autoplay: !isCovered, margin: '200px 0px' });
  return (
    <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[16px] bg-primary-tint">
      <SampleVideo
        styleId={style.id}
        label={`דוגמה: סגנון ${style.name}`}
        fadeIn
        {...videoProps}
      />
      <button
        type="button"
        onClick={onOpen}
        className="absolute inset-0 flex cursor-pointer items-end justify-center rounded-[16px] p-2 -outline-offset-4 focus-visible:outline-3 focus-visible:outline-ring min-[1200px]:p-3"
      >
        <span className="flex h-8 items-center gap-1 rounded-full bg-card/90 px-2 text-[13px] font-medium whitespace-nowrap text-foreground min-[1200px]:h-11 min-[1200px]:gap-2 min-[1200px]:px-4 min-[1200px]:text-[15px]">
          <IconVolume aria-hidden className="size-4 min-[1200px]:size-5" stroke={1.75} />
          {/* One flex item, so the gap does not split the words */}
          <span>
            {/* The small video of a row has no room for the whole label */}
            <span className="max-[1199px]:sr-only">לצפייה </span>
            עם מוזיקה
            <span className="sr-only">, סגנון {style.name}</span>
          </span>
        </span>
      </button>
    </div>
  );
}

interface StyleCardProps extends StyleVideoProps {
  isChosen: boolean;
  onChoose: () => void;
}

/** A row, video beside details, so styles compare without long scrolling; a column on desktop */
function StyleCard({ style, isChosen, onChoose, ...video }: StyleCardProps) {
  return (
    <li
      className={cn(
        'grid grid-cols-[min(40%,200px)_1fr] gap-4 rounded-[24px] bg-app-shell p-4 ring-2 ring-transparent transition-shadow duration-300 min-[1200px]:flex min-[1200px]:flex-col min-[1200px]:gap-5 min-[1200px]:p-5',
        isChosen && 'ring-primary-strong',
      )}
    >
      <StyleVideo style={style} {...video} />
      <div className="min-w-0 self-center min-[1200px]:flex-1 min-[1200px]:self-stretch">
        <h3 className="mb-2 text-[22px] leading-tight font-medium min-[1200px]:text-[28px] min-[1200px]:font-light">
          {style.name}
        </h3>
        <p className="mb-3 text-[15px] leading-[1.5] text-muted-foreground min-[1200px]:text-[17px]">
          {style.description}
        </p>
        <p className="flex items-center gap-1.5 text-[15px]">
          <IconClock
            aria-hidden
            className="size-[18px] shrink-0 text-primary-strong"
            stroke={1.5}
          />
          {style.seconds} שניות
        </p>
      </div>
      {/* A link: choosing leads straight to the form, and the back button returns here */}
      <Button
        asChild
        variant={isChosen ? 'soft' : 'default'}
        className="col-span-2 h-12 w-full rounded-full text-base min-[1200px]:h-[52px] min-[1200px]:text-[17px]"
      >
        <a href="#order" onClick={onChoose}>
          {isChosen ? <IconCheck aria-hidden className="size-5" /> : null}
          <span>
            {isChosen ? 'נבחר, להמשך הזמנה' : 'בחירת סגנון'}
            <span className="sr-only"> {style.name}</span>
          </span>
        </a>
      </Button>
    </li>
  );
}

/** Every style side by side, each with its video, its details and a button that orders it */
export function StylePicker() {
  const { chosenId, selectStyle } = useStyleSelection();
  const [openId, setOpenId] = useState<MomentsStyle['id'] | null>(null);

  return (
    <>
      <SharedFacts />
      <ul className="grid gap-4 min-[761px]:grid-cols-2 min-[1200px]:grid-cols-4 min-[1200px]:gap-6">
        {MOMENTS_STYLES.map((style) => (
          <StyleCard
            key={style.id}
            style={style}
            isChosen={style.id === chosenId}
            onChoose={() => selectStyle(style.id)}
            isCovered={openId !== null}
            onOpen={() => setOpenId(style.id)}
          />
        ))}
      </ul>
      {MOMENTS_STYLES.map((style) => (
        <FullScreenVideo
          key={style.id}
          video={{
            title: style.name,
            label: `דוגמה: סגנון ${style.name}`,
            poster: MOMENTS_SAMPLES[style.id].poster,
            src: MOMENTS_SAMPLES[style.id].fullScreenSrc,
          }}
          isOpen={openId === style.id}
          onOpenChange={(isOpen) => setOpenId(isOpen ? style.id : null)}
        />
      ))}
    </>
  );
}
