'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { RISE } from './motion';

interface RevealOnScrollProps extends React.ComponentProps<'div'> {
  /** Milliseconds to wait once on screen, to stagger neighbours */
  delay?: number;
}

/**
 * Lets a block rise in the first time it is scrolled to. The server sends it
 * visible and it is hidden only once the page runs and finds it below the fold,
 * so nothing depends on JavaScript to be readable and nothing on screen blinks.
 */
export function RevealOnScroll({ delay = 0, className, style, ...props }: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'idle' | 'waiting' | 'shown'>('idle');

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let isWaiting = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!isWaiting && !entry.isIntersecting && entry.boundingClientRect.top > 0) {
          isWaiting = true;
          setState('waiting');
          return;
        }
        if (isWaiting && !entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        // Reached, passed by a jump down the page, or on screen from the start.
        if (isWaiting) setState('shown');
        observer.disconnect();
      },
      { rootMargin: '0px 0px -60px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(state === 'waiting' && 'opacity-0', state === 'shown' && RISE, className)}
      style={{ ...style, animationDelay: `${delay}ms` }}
      {...props}
    />
  );
}
