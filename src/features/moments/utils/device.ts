export type DownloadDevice = 'ios' | 'android' | 'desktop';

/** An iPad reports itself as a Mac; a real Mac has no touch points */
export function downloadDevice(userAgent: string, maxTouchPoints: number): DownloadDevice {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) return 'ios';
  return /Android/.test(userAgent) ? 'android' : 'desktop';
}
