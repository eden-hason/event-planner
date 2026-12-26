import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MomentsStyleId } from '../types';
import { INITIAL_CENTER, slotOf, swipeTarget } from './gallery';
import { MOMENTS_STYLES } from './styles';

const slots = (center: MomentsStyleId) =>
  Object.fromEntries(MOMENTS_STYLES.map(({ id }) => [slotOf(center, id), id]));

describe('slotOf', () => {
  it('opens with beach in the centre, embroidery right, envelope left and tray behind', () => {
    assert.deepEqual(slots(INITIAL_CENTER), {
      right: 'embroidery',
      center: 'beach',
      left: 'envelope',
      back: 'tray',
    });
  });

  it('turns the ring one step when the right video comes to the centre', () => {
    assert.deepEqual(slots('embroidery'), {
      right: 'tray',
      center: 'embroidery',
      left: 'beach',
      back: 'envelope',
    });
  });

  it('turns the ring the other way when the left video comes to the centre', () => {
    assert.deepEqual(slots('envelope'), {
      right: 'beach',
      center: 'envelope',
      left: 'tray',
      back: 'embroidery',
    });
  });

  it('gives every style a slot of its own, whichever is in the centre', () => {
    for (const { id } of MOMENTS_STYLES) {
      assert.equal(Object.keys(slots(id)).length, MOMENTS_STYLES.length);
    }
  });
});

describe('swipeTarget', () => {
  it('pulls in the video from the side the finger came from', () => {
    assert.equal(swipeTarget('beach', -80), 'embroidery');
    assert.equal(swipeTarget('beach', 80), 'envelope');
  });

  it('reaches every style and comes back to the start, swiping one way', () => {
    const seen: MomentsStyleId[] = [];
    let center: MomentsStyleId = INITIAL_CENTER;
    do {
      seen.push(center);
      center = swipeTarget(center, -80) ?? center;
    } while (center !== INITIAL_CENTER && seen.length < 10);
    assert.equal(seen.length, MOMENTS_STYLES.length);
  });

  it('ignores a tap that slid a little', () => {
    assert.equal(swipeTarget('beach', 40), null);
    assert.equal(swipeTarget('beach', -12), null);
  });
});
