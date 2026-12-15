import { createClient } from '@/lib/supabase/client';

export interface UploadResult {
  url: string | null;
  error: string | null;
}

/**
 * Uploads a file directly to Supabase Storage from the client.
 * This avoids the 1MB server action body limit by uploading directly.
 *
 * @param file - The File to upload
 * @param bucket - The storage bucket name
 * @param path - The path within the bucket (e.g., 'eventId/front-timestamp.png')
 * @returns The public URL of the uploaded file or an error
 */
export async function uploadToStorage(
  file: File,
  bucket: string,
  path: string,
): Promise<UploadResult> {
  try {
    const supabase = createClient();

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        contentType: file.type,
        upsert: true,
      });

    if (error) {
      console.error('Storage upload error:', error);
      return { url: null, error: error.message };
    }

    // Get the public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(data.path);

    return { url: publicUrl, error: null };
  } catch (error) {
    console.error('Unexpected upload error:', error);
    return {
      url: null,
      error: error instanceof Error ? error.message : 'Upload failed',
    };
  }
}

/**
 * Uploads a user avatar to Supabase Storage.
 * Path: {userId}/avatar.{ext} — upsert overwrites previous avatar.
 */
export async function uploadAvatarImage(
  file: File,
  userId: string,
): Promise<UploadResult> {
  const extension = file.name.split('.').pop() || 'jpg';
  const path = `${userId}/avatar.${extension}`;
  return uploadToStorage(file, 'avatars', path);
}

/** The largest invitation image an Owner may upload. */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
/** WhatsApp's own limit for a video header: MP4, up to 16 MB. */
export const VIDEO_MAX_BYTES = 16 * 1024 * 1024;

/**
 * Uploads an invitation image to Supabase Storage.
 * Generates a unique filename based on event ID and timestamp.
 *
 * @param file - The image file to upload
 * @param eventId - The event ID to organize uploads
 * @returns The public URL of the uploaded image or an error
 */
export async function uploadInvitationImage(
  file: File,
  eventId: string,
): Promise<UploadResult> {
  const extension = file.name.split('.').pop() || 'png';
  const timestamp = Date.now();
  const path = `${eventId}/invitation-${timestamp}.${extension}`;

  return uploadToStorage(file, 'invitations', path);
}

/**
 * Uploads the video a Bespoke Template sends as its WhatsApp header.
 * Foldered by event ID like the invitation image, so the same ownership check
 * guards both buckets.
 *
 * One path per Event, overwritten on replace, so a replaced video leaves no
 * orphan behind. The returned URL carries a version, so neither a CDN nor
 * Meta's media cache keeps serving the video it replaced.
 */
export async function uploadInvitationVideo(
  file: File,
  eventId: string,
): Promise<UploadResult> {
  const result = await uploadToStorage(file, 'invitation-videos', `${eventId}/invitation-video.mp4`);
  return result.url ? { ...result, url: `${result.url}?v=${Date.now()}` } : result;
}

/**
 * Uploads a Save the Date's own image (ADR 0064), apart from the invitation
 * image: same bucket and folder, so the same ownership check guards it, under
 * its own name so it never replaces the invitation image.
 */
export async function uploadSaveTheDateImage(
  file: File,
  eventId: string,
): Promise<UploadResult> {
  const extension = file.name.split('.').pop() || 'png';
  return uploadToStorage(file, 'invitations', `${eventId}/save-the-date-${Date.now()}.${extension}`);
}

/**
 * Uploads a Save the Date's own video (ADR 0064). One path per Event, as the
 * invitation video, and versioned for the same reason.
 */
export async function uploadSaveTheDateVideo(
  file: File,
  eventId: string,
): Promise<UploadResult> {
  const result = await uploadToStorage(file, 'invitation-videos', `${eventId}/save-the-date.mp4`);
  return result.url ? { ...result, url: `${result.url}?v=${Date.now()}` } : result;
}

/**
 * Uploads a Follow-up's own image (ADR 0065), apart from the invitation
 * image: same bucket and folder, so the same ownership check guards it, named
 * for its Schedule so two Follow-ups never share a file.
 */
export async function uploadFollowUpImage(
  file: File,
  eventId: string,
  scheduleId: string,
): Promise<UploadResult> {
  const extension = file.name.split('.').pop() || 'png';
  return uploadToStorage(
    file,
    'invitations',
    `${eventId}/follow-up-${scheduleId}-${Date.now()}.${extension}`,
  );
}
