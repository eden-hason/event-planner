import type { MomentsVideoState } from '../types';

/** Turned off outranks the rest: whatever is behind the link, nobody sees it */
export function momentsVideoState(video: {
  publishedAt: string | null;
  disabledAt: string | null;
}): MomentsVideoState {
  if (video.disabledAt) return 'off';
  return video.publishedAt ? 'ready' : 'in-progress';
}

export const MOMENTS_STATE_LABELS: Record<MomentsVideoState, string> = {
  'in-progress': 'בהכנה',
  ready: 'מוכן',
  off: 'כבוי',
};

/** Which of the current files the couple has saved */
export function momentsDownloadsLabel(video: {
  publishedAt: string | null;
  musicDownloadedAt: string | null;
  noMusicDownloadedAt: string | null;
}): string {
  if (!video.publishedAt) return 'עוד לא פורסם';
  if (video.musicDownloadedAt && video.noMusicDownloadedAt) return 'שתי הגרסאות';
  if (video.musicDownloadedAt) return 'רק עם מוזיקה';
  if (video.noMusicDownloadedAt) return 'רק בלי מוזיקה';
  return 'עוד לא הורידו';
}

/** Matches the `moments-videos` bucket's own limit */
export const MOMENTS_FILE_MAX_BYTES = 50 * 1024 * 1024;

/** 12.4MB */
export function megabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}
