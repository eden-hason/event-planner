import beachPoster from '@/assets/moments/beach-poster.jpg';
import embroideryPoster from '@/assets/moments/embroidery-poster.jpg';
import envelopePoster from '@/assets/moments/envelope-poster.jpg';
import trayPoster from '@/assets/moments/tray-poster.jpg';
import type { MomentsSample, MomentsStyleId } from '../types';

/**
 * The sample videos live in the public `marketing-videos` bucket of whichever
 * Supabase project the app points at. The local stack starts without them: fill
 * it with `node scripts/upload-marketing-videos.mjs`.
 *
 * They are cached for a year, so a changed video is a new version, never the
 * same name again.
 *
 * Phones get 720p too: their screens pack three pixels into each CSS one, and
 * at 480p the lettering went soft.
 */
const VIDEOS_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/marketing-videos`;

export const MOMENTS_SAMPLES: Record<MomentsStyleId, MomentsSample> = {
  beach: {
    poster: beachPoster,
    src: `${VIDEOS_URL}/beach-720.v2.mp4`,
    fullScreenSrc: `${VIDEOS_URL}/beach-1080.v2.mp4`,
  },
  embroidery: {
    poster: embroideryPoster,
    src: `${VIDEOS_URL}/embroidery-720.v2.mp4`,
    fullScreenSrc: `${VIDEOS_URL}/embroidery-1080.v2.mp4`,
  },
  envelope: {
    poster: envelopePoster,
    src: `${VIDEOS_URL}/envelope-720.v2.mp4`,
    fullScreenSrc: `${VIDEOS_URL}/envelope-1080.v2.mp4`,
  },
  tray: {
    poster: trayPoster,
    src: `${VIDEOS_URL}/tray-720.v1.mp4`,
    fullScreenSrc: `${VIDEOS_URL}/tray-1080.v1.mp4`,
  },
};
