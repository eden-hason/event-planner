'use server';

import { z } from 'zod';
import { MOMENTS_VIDEOS_BUCKET } from '@/features/moments/services/video-files';
import type { MomentsStyleId } from '@/features/moments/types';
import { assertAdmin } from '@/lib/supabase/admin';
import { pageAll } from '@/lib/supabase/row-cap';
import { createServiceClient } from '@/lib/supabase/service';
import type { MomentsVideoDetail, MomentsVideoFile, MomentsVideoRow } from '../types';

const ROW_COLUMNS =
  'id, bride_name, groom_name, wedding_date, style, published_at, disabled_at, music_downloaded_at, no_music_downloaded_at';

type Row = {
  id: string;
  bride_name: string;
  groom_name: string;
  wedding_date: string;
  style: MomentsStyleId;
  published_at: string | null;
  disabled_at: string | null;
  music_downloaded_at: string | null;
  no_music_downloaded_at: string | null;
};

type DetailRow = Row & {
  code: string;
  phone: string;
  music_path: string | null;
  no_music_path: string | null;
  poster_path: string | null;
};

function toRow(row: Row): MomentsVideoRow {
  return {
    id: row.id,
    brideName: row.bride_name,
    groomName: row.groom_name,
    weddingDate: row.wedding_date,
    style: row.style,
    publishedAt: row.published_at,
    disabledAt: row.disabled_at,
    musicDownloadedAt: row.music_downloaded_at,
    noMusicDownloadedAt: row.no_music_downloaded_at,
  };
}

/** Every Save the Date Video that was ordered, newest first */
export async function getMomentsVideos(): Promise<MomentsVideoRow[]> {
  await assertAdmin();
  const supabase = createServiceClient();
  const rows = await pageAll<Row>((from, to) =>
    supabase
      .from('moments_videos')
      .select(ROW_COLUMNS)
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to),
  );
  return rows.map(toRow);
}

/** One video with its files, or null when there is none with this id */
export async function getMomentsVideoDetail(id: string): Promise<MomentsVideoDetail | null> {
  await assertAdmin();
  if (!z.guid().safeParse(id).success) return null;

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('moments_videos')
    .select(`${ROW_COLUMNS}, code, phone, music_path, no_music_path, poster_path`)
    .eq('id', id)
    .maybeSingle<DetailRow>();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const bucket = supabase.storage.from(MOMENTS_VIDEOS_BUCKET);
  // The size and the still are only for show, so neither failing hides the form
  const fileOf = async (path: string | null): Promise<MomentsVideoFile | null> => {
    if (!path) return null;
    const { data: info } = await bucket.info(path);
    return { bytes: info?.size ?? null };
  };
  const [music, noMusic, poster] = await Promise.all([
    fileOf(data.music_path),
    fileOf(data.no_music_path),
    data.poster_path ? bucket.createSignedUrl(data.poster_path, 60 * 60) : null,
  ]);

  // Not the page's own origin: the Back Office is on a subdomain of its own.
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return {
    ...toRow(data),
    phone: data.phone,
    link: `${site.replace(/\/$/, '')}/moments/${data.code}`,
    music,
    noMusic,
    posterUrl: poster?.data?.signedUrl ?? null,
  };
}
