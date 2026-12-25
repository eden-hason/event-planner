'use server';

import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  MomentsVideoFormSchema,
  MomentsVideoVersionSchema,
  type MomentsVideoFormValues,
} from '@/features/moments/schemas/video';
import { MOMENTS_VIDEOS_BUCKET } from '@/features/moments/services/video-files';
import type { MomentsVideoVersion } from '@/features/moments/types';
import { toE164 } from '@/lib/phone';
import { assertAdmin } from '@/lib/supabase/admin';
import { createServiceClient } from '@/lib/supabase/service';

export type MomentsVideoResult = { success: boolean; message: string };

const IdSchema = z.guid();
const INVALID: MomentsVideoResult = { success: false, message: 'הפרטים לא תקינים' };
const GONE: MomentsVideoResult = { success: false, message: 'הסרטון לא נמצא' };

function toColumns(values: MomentsVideoFormValues) {
  return {
    bride_name: values.brideName,
    groom_name: values.groomName,
    wedding_date: values.weddingDate,
    style: values.style,
    phone: toE164(values.phone),
  };
}

/** Changes one video, and reports a failure or a video that is not there */
async function updateVideo(
  id: string,
  changes: Record<string, string | null>,
  messages: { success: string; error: string },
): Promise<MomentsVideoResult> {
  if (!IdSchema.safeParse(id).success) return GONE;
  const { data, error } = await createServiceClient()
    .from('moments_videos')
    .update(changes)
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) {
    console.error('Moments video update failed:', error);
    return { success: false, message: messages.error };
  }
  return data ? { success: true, message: messages.success } : GONE;
}

/** Saves an order and makes its link, which shows "in progress" from now on */
export async function createMomentsVideo(
  input: MomentsVideoFormValues,
): Promise<MomentsVideoResult & { id?: string }> {
  await assertAdmin();
  const parsed = MomentsVideoFormSchema.safeParse(input);
  if (!parsed.success) return INVALID;

  const { data, error } = await createServiceClient()
    .from('moments_videos')
    .insert(toColumns(parsed.data))
    .select('id')
    .single();
  if (error) {
    console.error('Moments video creation failed:', error);
    return { success: false, message: 'לא הצלחנו ליצור את הסרטון' };
  }
  return { success: true, message: 'הקישור מוכן', id: data.id };
}

export async function updateMomentsVideo(
  id: string,
  input: MomentsVideoFormValues,
): Promise<MomentsVideoResult> {
  await assertAdmin();
  const parsed = MomentsVideoFormSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  return updateVideo(id, toColumns(parsed.data), {
    success: 'הפרטים נשמרו',
    error: 'לא הצלחנו לשמור את הפרטים',
  });
}

export async function publishMomentsVideo(id: string): Promise<MomentsVideoResult> {
  await assertAdmin();
  // The table itself refuses a video that is missing a file
  return updateVideo(
    id,
    { published_at: new Date().toISOString() },
    { success: 'הסרטון פורסם', error: 'לא הצלחנו לפרסם. ודאו ששתי הגרסאות הועלו' },
  );
}

/** Takes the page back to "in progress" while a correction is made */
export async function unpublishMomentsVideo(id: string): Promise<MomentsVideoResult> {
  await assertAdmin();
  return updateVideo(
    id,
    { published_at: null },
    { success: 'הדף חזר למצב בהכנה', error: 'לא הצלחנו להחזיר את הדף למצב בהכנה' },
  );
}

export async function setMomentsVideoLinkOn(id: string, isOn: boolean): Promise<MomentsVideoResult> {
  await assertAdmin();
  return updateVideo(
    id,
    { disabled_at: isOn ? null : new Date().toISOString() },
    isOn
      ? { success: 'הקישור פעיל', error: 'לא הצלחנו להפעיל את הקישור' }
      : { success: 'הקישור כובה', error: 'לא הצלחנו לכבות את הקישור' },
  );
}

export type MomentsUploadTicket = { path: string; uploadUrl: string };

/**
 * Where the browser may put a file, and nowhere else: the files are too large
 * for a Server Action, so they go straight to storage. Every upload gets a new
 * name, so a replaced video never comes back from a cache.
 */
export async function createMomentsUpload(
  id: string,
  kind: 'video' | 'poster',
): Promise<MomentsUploadTicket | null> {
  await assertAdmin();
  if (!IdSchema.safeParse(id).success) return null;

  const path = `${id}/${randomUUID()}.${kind === 'poster' ? 'jpg' : 'mp4'}`;
  const { data, error } = await createServiceClient()
    .storage.from(MOMENTS_VIDEOS_BUCKET)
    .createSignedUploadUrl(path);
  if (error) {
    console.error('Moments upload link failed:', error);
    return null;
  }
  return { path, uploadUrl: data.signedUrl };
}

/**
 * Puts an uploaded file behind the couple's link. The still belongs to the
 * version with music, the one the page plays. The version's download is
 * forgotten: nobody has saved the new file yet.
 */
export async function attachMomentsFile(
  id: string,
  version: MomentsVideoVersion,
  paths: { video: string; poster?: string },
): Promise<MomentsVideoResult> {
  await assertAdmin();
  const isOwn = (path: string) => path.startsWith(`${id}/`);
  if (!MomentsVideoVersionSchema.safeParse(version).success || !isOwn(paths.video)) return INVALID;
  if (version === 'music' && (!paths.poster || !isOwn(paths.poster))) return INVALID;

  const bucket = createServiceClient().storage.from(MOMENTS_VIDEOS_BUCKET);
  const uploaded = [paths.video, ...(version === 'music' && paths.poster ? [paths.poster] : [])];
  const found = await Promise.all(uploaded.map((path) => bucket.exists(path)));
  if (found.some(({ data }) => !data)) {
    return { success: false, message: 'הקובץ לא הגיע לאחסון. נסו להעלות שוב' };
  }

  return updateVideo(
    id,
    version === 'music'
      ? {
          music_path: paths.video,
          poster_path: paths.poster ?? null,
          music_downloaded_at: null,
        }
      : { no_music_path: paths.video, no_music_downloaded_at: null },
    { success: 'הקובץ הועלה', error: 'הקובץ הועלה, אבל לא הצלחנו לשמור אותו' },
  );
}
