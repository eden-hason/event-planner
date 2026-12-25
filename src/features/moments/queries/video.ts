import { cache } from 'react';
import { israelToday } from '@/lib/date-time';
import { createServiceClient } from '@/lib/supabase/service';
import { MOMENTS_VIDEO_COLUMNS, MomentsVideoRowSchema } from '../schemas/video';
import { MOMENTS_VIDEOS_BUCKET } from '../services/video-files';
import type { MomentsVideoPage } from '../types';

/** How long the files on an open page keep working after its link is turned off */
const PAGE_URL_SECONDS = 60 * 60;

/**
 * The delivery page behind a code, or null when the link is wrong or turned
 * off - the page treats both the same. Read with the service role: the code is
 * the only key, and nobody can list the table.
 */
export const getMomentsVideoPage = cache(async function getMomentsVideoPage(
  code: string,
): Promise<MomentsVideoPage | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('moments_videos')
    .select(MOMENTS_VIDEO_COLUMNS)
    .eq('code', code)
    .is('disabled_at', null)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const video = MomentsVideoRowSchema.parse(data);
  const today = israelToday();
  const details = {
    code: video.code,
    brideName: video.brideName,
    groomName: video.groomName,
    weddingDate: video.weddingDate,
  };

  // The table refuses a published video without its files; this only tells TypeScript.
  if (!video.publishedAt || !video.musicPath || !video.posterPath) {
    return {
      ...details,
      state: 'in-progress',
      style: video.style,
      isPromisedToday: video.promisedOn === today,
    };
  }

  const bucket = supabase.storage.from(MOMENTS_VIDEOS_BUCKET);
  const [videoFile, poster] = await Promise.all([
    bucket.createSignedUrl(video.musicPath, PAGE_URL_SECONDS),
    bucket.createSignedUrl(video.posterPath, PAGE_URL_SECONDS),
  ]);
  if (videoFile.error) throw videoFile.error;
  if (poster.error) throw poster.error;

  return {
    ...details,
    state: 'ready',
    videoUrl: videoFile.data.signedUrl,
    posterUrl: poster.data.signedUrl,
    hasDiscount: video.weddingDate >= today,
  };
});
