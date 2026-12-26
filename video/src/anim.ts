import { interpolate, spring, Easing } from 'remotion';
import { FPS } from './timeline';

/** 0 before `start`, easing to 1 over `duration` frames. */
export function ease(frame: number, start: number, duration: number): number {
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.33, 0, 0.2, 1),
  });
}

/** A soft spring that starts at `start`. */
export function pop(frame: number, start: number, damping = 16): number {
  if (frame < start) return 0;
  return spring({ frame: frame - start, fps: FPS, config: { damping, stiffness: 170, mass: 0.7 } });
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Kululu brand, from src/app/palette.css. */
export const BRAND = {
  lavender50: '#f9f6ff',
  lavender100: '#f2ebff',
  lavender200: '#e4d6ff',
  lavender300: '#c4a1ff',
  lavender500: '#a066ee',
  lavender700: '#773dbc',
  lavender950: '#311a50',
  plum50: '#fbf8fc',
  plum200: '#ebe4ee',
  plum500: '#6f6276',
  plum900: '#221a26',
  green500: '#10b981',
  greenTint: '#d1fae5',
  greenStrong: '#047857',
  amber400: '#fbbf24',
  amberTint: '#fef3c7',
  amberStrong: '#b45309',
  red400: '#f87171',
  redTint: '#fee2e2',
  redStrong: '#b91c1c',
};

/** The chat app's look. */
export const WA = {
  green: '#1daa61',
  wallpaper: '#efe7de',
  incoming: '#ffffff',
  outgoing: '#d9fdd3',
  text: '#111b21',
  meta: '#667781',
  link: '#027eb5',
  tick: '#53bdeb',
  bar: '#f6f5f3',
  divider: '#e9edef',
};

export const FONT = "'Heebo', 'Noto Color Emoji', sans-serif";
