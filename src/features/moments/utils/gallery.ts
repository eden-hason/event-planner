import type { MomentsStyleId } from '../types';

/** Where a hero video sits. The one at the back waits unseen behind the centre */
export type GallerySlot = 'right' | 'center' | 'left' | 'back';

/** The hero videos on a ring: each one's right neighbour comes before it */
const RING: readonly MomentsStyleId[] = ['embroidery', 'beach', 'envelope', 'tray'];

export const INITIAL_CENTER: MomentsStyleId = 'beach';

/** By how many steps along the ring a video follows the one in the centre */
const SLOTS: readonly GallerySlot[] = ['center', 'left', 'back', 'right'];

/** Where the video `id` sits, physically, while `center` is in the middle */
export function slotOf(center: MomentsStyleId, id: MomentsStyleId): GallerySlot {
  const steps = RING.indexOf(id) - RING.indexOf(center);
  return SLOTS[(steps + RING.length) % RING.length];
}

const SWIPE_THRESHOLD = 40;

/** The side video a horizontal swipe pulls in, or null if it was too short */
export function swipeTarget(center: MomentsStyleId, deltaX: number): MomentsStyleId | null {
  if (Math.abs(deltaX) <= SWIPE_THRESHOLD) return null;
  const slot: GallerySlot = deltaX < 0 ? 'right' : 'left';
  return RING.find((id) => slotOf(center, id) === slot) ?? null;
}
