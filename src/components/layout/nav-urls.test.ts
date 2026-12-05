import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getEventIdFromPathname, resolveNavEventId } from './nav-urls';

const events = [{ id: 'newest' }, { id: 'older' }];

test('inside an Event, the nav leads into that Event', () => {
  assert.equal(resolveNavEventId('older', 'newest', events), 'older');
});

test('above an Event, the nav leads back into the last one open', () => {
  assert.equal(resolveNavEventId(null, 'older', events), 'older');
});

test('with no Event open yet, the nav leads into the newest', () => {
  assert.equal(resolveNavEventId(null, null, events), 'newest');
});

test('a remembered Event that is gone falls back to the newest', () => {
  assert.equal(resolveNavEventId(null, 'deleted', events), 'newest');
});

test('with no Event at all, the nav has nowhere to lead', () => {
  assert.equal(resolveNavEventId(null, 'older', []), null);
});

test('the Events Page and the onboarding sheet are above any Event', () => {
  assert.equal(getEventIdFromPathname('/app'), null);
  assert.equal(getEventIdFromPathname('/app/new'), null);
  assert.equal(getEventIdFromPathname('/app/abc/guests'), 'abc');
});
