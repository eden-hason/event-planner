import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { INITIAL_GALLERY, bringToCenter, gallerySlots, slotOf, swipeTarget } from './gallery';

describe('gallerySlots', () => {
  it('opens with beach in the centre, embroidery right and envelope left', () => {
    assert.deepEqual(gallerySlots(INITIAL_GALLERY.center), {
      right: 'embroidery',
      center: 'beach',
      left: 'envelope',
    });
  });
});

describe('bringToCenter', () => {
  it('moves the right video in, the centre one left, and the third across to the right', () => {
    const next = bringToCenter(INITIAL_GALLERY, 'embroidery');
    assert.deepEqual(next, { center: 'embroidery', crossing: 'envelope' });
    assert.equal(slotOf(next, 'beach'), 'left');
    assert.equal(slotOf(next, 'envelope'), 'right');
  });

  it('moves the left video in, the centre one right, and the third across to the left', () => {
    const next = bringToCenter(INITIAL_GALLERY, 'envelope');
    assert.deepEqual(next, { center: 'envelope', crossing: 'embroidery' });
    assert.equal(slotOf(next, 'beach'), 'right');
    assert.equal(slotOf(next, 'embroidery'), 'left');
  });

  it('changes nothing for the video already in the centre', () => {
    assert.equal(bringToCenter(INITIAL_GALLERY, 'beach'), INITIAL_GALLERY);
  });

  it('comes back to the start after three moves the same way', () => {
    let state = INITIAL_GALLERY;
    for (let i = 0; i < 3; i++) state = bringToCenter(state, gallerySlots(state.center).right);
    assert.equal(state.center, 'beach');
  });
});

describe('swipeTarget', () => {
  it('pulls in the video from the side the finger came from', () => {
    assert.equal(swipeTarget('beach', -80), 'embroidery');
    assert.equal(swipeTarget('beach', 80), 'envelope');
  });

  it('ignores a tap that slid a little', () => {
    assert.equal(swipeTarget('beach', 40), null);
    assert.equal(swipeTarget('beach', -12), null);
  });
});
