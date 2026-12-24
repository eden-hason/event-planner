import type { MomentsStyleId } from '../types';

export type GallerySlot = 'right' | 'center' | 'left';

export interface GalleryState {
  center: MomentsStyleId;
  /** The card that last crossed from one side to the other, behind the rest */
  crossing: MomentsStyleId | null;
}

/** The hero videos on a ring: each one's right neighbour comes before it */
const RING: readonly MomentsStyleId[] = ['embroidery', 'beach', 'envelope'];

export const INITIAL_GALLERY: GalleryState = { center: 'beach', crossing: null };

/** Which video sits where, physically, while `center` is in the middle */
export function gallerySlots(center: MomentsStyleId): Record<GallerySlot, MomentsStyleId> {
  const index = RING.indexOf(center);
  return {
    right: RING[(index + RING.length - 1) % RING.length],
    center,
    left: RING[(index + 1) % RING.length],
  };
}

export function slotOf(state: GalleryState, id: MomentsStyleId): GallerySlot {
  const slots = gallerySlots(state.center);
  if (slots.center === id) return 'center';
  return slots.right === id ? 'right' : 'left';
}

/**
 * Brings a side video to the middle. The one in the middle moves to the side
 * the new one left open, and the third crosses to the opposite side.
 */
export function bringToCenter(state: GalleryState, id: MomentsStyleId): GalleryState {
  if (id === state.center) return state;
  const slots = gallerySlots(state.center);
  return { center: id, crossing: id === slots.right ? slots.left : slots.right };
}

const SWIPE_THRESHOLD = 40;

/** The side video a horizontal swipe pulls in, or null if it was too short */
export function swipeTarget(center: MomentsStyleId, deltaX: number): MomentsStyleId | null {
  if (Math.abs(deltaX) <= SWIPE_THRESHOLD) return null;
  const slots = gallerySlots(center);
  return deltaX < 0 ? slots.right : slots.left;
}
