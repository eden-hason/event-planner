/** How long to wait for the browser to read a video from the device */
const READ_TIMEOUT_MS = 20_000;

/** Just before the end: the very last moment has no frame to draw in some browsers */
const FROM_END_SECONDS = 0.15;

/**
 * The still a video's page shows, as a JPEG: the end of the video, when the
 * names and date are visible. Rejects when the browser cannot play the file, in
 * which case the couple's browser could not either.
 */
export async function captureFinalFrame(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  const next = (event: 'loadeddata' | 'seeked') =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`No ${event}`)), READ_TIMEOUT_MS);
      video.addEventListener(event, () => (clearTimeout(timer), resolve()), { once: true });
      video.addEventListener(
        'error',
        () => (clearTimeout(timer), reject(video.error ?? new Error('Unreadable video'))),
        { once: true },
      );
    });

  try {
    const loaded = next('loadeddata');
    video.src = url;
    video.load();
    await loaded;

    const seeked = next('seeked');
    video.currentTime = Math.max(0, video.duration - FROM_END_SECONDS);
    await seeked;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('No still'))),
        'image/jpeg',
        0.85,
      ),
    );
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

/**
 * Puts a file at a signed upload link. XMLHttpRequest rather than the storage
 * client, because only it reports progress, and 50 MB from a phone takes a while.
 */
export function putFile(
  uploadUrl: string,
  file: Blob,
  contentType: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', uploadUrl);
    request.setRequestHeader('content-type', contentType);
    request.setRequestHeader('cache-control', 'max-age=3600');
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error(`Upload: ${request.status}`));
    request.onerror = () => reject(new Error('Upload: network'));
    request.send(file);
  });
}
