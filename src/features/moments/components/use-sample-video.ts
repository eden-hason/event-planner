'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Whether `play()` failed because the browser would not allow it. Any other
 * failure is an AbortError: only a pause that came before the video had loaded.
 */
export function isRefusal(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'NotAllowedError';
}

interface UseSampleVideoOptions {
  /**
   * Whether the video may start, and so download, by itself. While false it
   * stays a poster until the visitor plays it.
   */
  autoplay: boolean;
  /** Out of sight although on screen, so it waits, whatever the visitor chose */
  isHidden?: boolean;
  /** Grows the area that counts as on screen, as an IntersectionObserver margin */
  margin?: string;
  /** Called once the first frame is actually showing */
  onFirstPlay?: () => void;
}

/**
 * Plays a muted sample video while it is on screen and pauses it while it is
 * not. A video the visitor paused stays paused until they play it again.
 *
 * Nothing downloads before the first play: the element is `preload="none"`, so
 * when a video plays is also when it loads.
 */
export function useSampleVideo({
  autoplay,
  isHidden = false,
  margin = '0px',
  onFirstPlay,
}: UseSampleVideoOptions) {
  const ref = useRef<HTMLVideoElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  /** The browser refused to autoplay (iPhone low-power mode, data saver) */
  const [isBlocked, setIsBlocked] = useState(false);
  /** The visitor's own last word, which outranks `autoplay` */
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null);

  const start = useCallback(() => {
    const video = ref.current;
    if (!video) return;
    // On the element too: a browser autoplays only a video that is muted there.
    video.muted = true;
    video.play().catch((error: unknown) => {
      if (isRefusal(error)) setIsBlocked(true);
    });
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      // Several changes can arrive together; the last one is current.
      (entries) => setOnScreen(entries[entries.length - 1].isIntersecting),
      { rootMargin: margin },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [margin]);

  const wantsToPlay = choice === null ? autoplay : choice === 'play';
  useEffect(() => {
    if (onScreen && !isHidden && wantsToPlay) start();
    else ref.current?.pause();
  }, [onScreen, isHidden, wantsToPlay, start]);

  /**
   * Called straight from a click: iOS allows a refused video to play only
   * inside the gesture itself, not from the effect that follows it.
   */
  const play = useCallback(() => {
    setChoice('play');
    start();
  }, [start]);

  const toggle = useCallback(() => {
    if (ref.current?.paused) {
      play();
    } else {
      setChoice('pause');
      ref.current?.pause();
    }
  }, [play]);

  return {
    isPlaying,
    isBlocked: isBlocked && !isPlaying,
    play,
    toggle,
    /** For `SampleVideo` */
    videoProps: {
      videoRef: ref,
      isRevealed: hasPlayed,
      onPlay: () => setIsPlaying(true),
      onPause: () => setIsPlaying(false),
      onPlaying: () => {
        setIsBlocked(false);
        if (!hasPlayed) onFirstPlay?.();
        setHasPlayed(true);
      },
    },
  };
}
