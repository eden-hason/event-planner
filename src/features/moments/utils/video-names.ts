import type { MomentsVideoVersion } from '../types';

/** noa-itay-save-the-date.mp4, and the same with -no-music */
export function videoFileName(
  brideName: string,
  groomName: string,
  version: MomentsVideoVersion,
): string {
  const names = `${brideName} ${groomName}`
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = [names, 'save-the-date'].filter(Boolean).join('-');
  return `${base}${version === 'no-music' ? '-no-music' : ''}.mp4`;
}

/** The average width of a Latin letter in Heebo, as a share of the font size */
const LETTER_WIDTH = 0.6;

/**
 * A font size that fits the longest of `lines` across its container (a size
 * container, for `cqi`), between two limits in px. Below the smaller one the
 * line wraps instead.
 */
export function fitFontSize(lines: string[], min: number, max: number): string {
  const longest = Math.max(1, ...lines.map((line) => line.length));
  const share = (100 / (longest * LETTER_WIDTH)).toFixed(2);
  return `clamp(${min}px, ${share}cqi, ${max}px)`;
}
