import { z } from 'zod';
import { toE164 } from '@/lib/phone';
import { coupleName } from './index';

const styleId = z.enum(['beach', 'embroidery', 'envelope', 'tray']);

/** A `moments_videos` row, without the phone number: it is never read for the page */
export const MomentsVideoRowSchema = z
  .object({
    code: z.string(),
    bride_name: z.string(),
    groom_name: z.string(),
    wedding_date: z.string(),
    style: styleId,
    music_path: z.string().nullable(),
    poster_path: z.string().nullable(),
    promised_on: z.string(),
    published_at: z.string().nullable(),
  })
  .transform((row) => ({
    code: row.code,
    brideName: row.bride_name.trim(),
    groomName: row.groom_name.trim(),
    weddingDate: row.wedding_date,
    style: row.style,
    musicPath: row.music_path,
    posterPath: row.poster_path,
    promisedOn: row.promised_on,
    publishedAt: row.published_at,
  }));

export const MOMENTS_VIDEO_COLUMNS =
  'code, bride_name, groom_name, wedding_date, style, music_path, poster_path, promised_on, published_at';

/** The two files a couple gets, as the download address names them */
export const MomentsVideoVersionSchema = z.enum(['music', 'no-music']);

/**
 * The details of a video as the Back Office edits them. Unlike the order form, a
 * wedding date that has passed is fine: old videos stay editable.
 */
export const MomentsVideoFormSchema = z.object({
  brideName: coupleName('כתבו את שם הכלה באנגלית'),
  groomName: coupleName('כתבו את שם החתן באנגלית'),
  weddingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'בחרו את תאריך החתונה'),
  style: styleId,
  phone: z
    .string()
    .trim()
    .min(1, 'כתבו מספר טלפון')
    .refine((value) => !value || toE164(value) !== null, 'מספר הטלפון לא תקין'),
});

export type MomentsVideoFormValues = z.infer<typeof MomentsVideoFormSchema>;
