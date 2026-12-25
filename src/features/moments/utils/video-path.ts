/**
 * The delivery page's address, whose last part is the code that opens it.
 * Imported directly by `instrumentation-client.ts` and the root layout's
 * analytics, which must not pull in this feature's barrel.
 */
const VIDEO_PATH = /\/moments\/[^/?#]+/;

export function isMomentsVideoPath(pathname: string): boolean {
  return VIDEO_PATH.test(pathname);
}

/** The address with the code taken out, for anything that leaves the app */
export function redactMomentsVideoCode(url: string): string {
  return url.replace(VIDEO_PATH, '/moments/[code]');
}
