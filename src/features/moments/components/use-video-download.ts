'use client';

import { useCallback, useRef, useState } from 'react';
import type { MomentsVideoVersion } from '../types';
import { downloadDevice, type DownloadDevice } from '../utils/device';

export type DownloadStatus =
  | 'idle'
  /** The link or the file is on its way */
  | 'preparing'
  /** The file arrived, but the tap that asked for it is over */
  | 'tap-again'
  | 'done'
  | 'failed';

function currentDevice(): DownloadDevice {
  return downloadDevice(navigator.userAgent, navigator.maxTouchPoints);
}

/** On an iPhone or iPad the share sheet is the only way into Photos */
function usesShareSheet(): boolean {
  if (currentDevice() !== 'ios' || !navigator.canShare) return false;
  return navigator.canShare({ files: [new File(['.'], 'video.mp4', { type: 'video/mp4' })] });
}

function isError(error: unknown, name: string): boolean {
  return error instanceof DOMException && error.name === name;
}

interface UseVideoDownloadOptions {
  code: string;
  version: MomentsVideoVersion;
  fileName: string;
}

/**
 * Saves one version of the video. Android and desktop download the file. An
 * iPhone opens the share sheet, and only right after a tap, so the file has to
 * be loaded by then: `prepare` loads it early, and a tap that comes before it
 * arrives ends in asking for another.
 */
export function useVideoDownload({ code, version, fileName }: UseVideoDownloadOptions) {
  const [status, setStatus] = useState<DownloadStatus>('idle');
  const [failures, setFailures] = useState(0);
  const [device, setDevice] = useState<DownloadDevice>('desktop');
  const file = useRef<File | null>(null);
  const loading = useRef<Promise<File> | null>(null);
  const isBusy = useRef(false);

  const endpoint = `/api/moments/${code}/${version}`;

  const requestUrl = useCallback(async (): Promise<string> => {
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error(`Download link: ${response.status}`);
    const { url } = (await response.json()) as { url: string };
    return url;
  }, [endpoint]);

  /** Loads the file once. A failure is forgotten, so the next tap tries again */
  const load = useCallback((): Promise<File> => {
    loading.current ??= (async () => {
      const response = await fetch(await requestUrl());
      if (!response.ok) throw new Error(`Video file: ${response.status}`);
      file.current = new File([await response.blob()], fileName, { type: 'video/mp4' });
      return file.current;
    })().catch((error: unknown) => {
      loading.current = null;
      throw error;
    });
    return loading.current;
  }, [fileName, requestUrl]);

  const prepare = useCallback(() => {
    // A failure here is silent: the tap loads it again and reports its own.
    if (usesShareSheet()) load().catch(() => {});
  }, [load]);

  const save = async () => {
    if (usesShareSheet()) {
      if (!file.current) {
        setStatus('preparing');
        await load();
        setStatus('tap-again');
        return;
      }
      // Before the sheet opens: the hint says what to choose in it
      setStatus('done');
      await navigator.share({ files: [file.current] });
    } else {
      setStatus('preparing');
      // The link answers with an attachment, so the page itself stays
      window.location.assign(await requestUrl());
      setStatus('done');
    }
    // Only for the team's own list, so it never fails the download
    fetch(endpoint, { method: 'POST', keepalive: true }).catch(() => {});
  };

  const start = async () => {
    if (isBusy.current) return;
    isBusy.current = true;
    setDevice(usesShareSheet() ? 'ios' : currentDevice() === 'android' ? 'android' : 'desktop');
    try {
      await save();
    } catch (error) {
      if (isError(error, 'AbortError')) {
        // Closed the share sheet without choosing
        setStatus('idle');
      } else if (isError(error, 'NotAllowedError')) {
        setStatus('tap-again');
      } else {
        console.error('Saving the video failed:', error);
        setFailures((count) => count + 1);
        setStatus('failed');
      }
    } finally {
      isBusy.current = false;
    }
  };

  return { status, failures, device, prepare, start };
}
