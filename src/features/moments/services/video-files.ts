import type { SupabaseClient } from '@supabase/supabase-js';
import type { MomentsVideoVersion } from '../types';
import { videoFileName } from '../utils/video-names';

export const MOMENTS_VIDEOS_BUCKET = 'moments-videos';

const PATH_COLUMN = { music: 'music_path', 'no-music': 'no_music_path' } as const;
const DOWNLOADED_COLUMN = {
  music: 'music_downloaded_at',
  'no-music': 'no_music_downloaded_at',
} as const;

/** Long enough for a 50 MB file on a slow phone to start, and no longer */
const DOWNLOAD_URL_SECONDS = 10 * 60;

/**
 * A fresh link that saves one version under the couple's names, or null when
 * the video is not published, is turned off, or does not exist.
 */
export async function createDownloadUrl(
  supabase: SupabaseClient,
  code: string,
  version: MomentsVideoVersion,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('moments_videos')
    .select('bride_name, groom_name, music_path, no_music_path')
    .eq('code', code)
    .not('published_at', 'is', null)
    .is('disabled_at', null)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { data: signed, error: signError } = await supabase.storage
    .from(MOMENTS_VIDEOS_BUCKET)
    .createSignedUrl(data[PATH_COLUMN[version]], DOWNLOAD_URL_SECONDS, {
      download: videoFileName(data.bride_name, data.groom_name, version),
    });
  if (signError) throw signError;
  return signed.signedUrl;
}

/** Records the first download of a version. Later ones leave the time as it is */
export async function recordDownload(
  supabase: SupabaseClient,
  code: string,
  version: MomentsVideoVersion,
): Promise<void> {
  const column = DOWNLOADED_COLUMN[version];
  const { error } = await supabase
    .from('moments_videos')
    .update({ [column]: new Date().toISOString() })
    .eq('code', code)
    .not('published_at', 'is', null)
    .is('disabled_at', null)
    .is(column, null);
  if (error) throw error;
}
