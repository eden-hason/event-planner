import { test } from 'node:test';
import assert from 'node:assert/strict';

import { extraSaveTheDateRejection, extraSaveTheDateRow } from './extra-save-the-date';

const NOW = new Date('2026-10-01T09:00:00Z');
const event = {
  status: 'published',
  eventDate: '2026-12-01T00:00:00Z',
  messagePlan: 'current' as const,
  canCreateSchedules: true,
};
const invitation = { scheduleTypeKey: 'invitation', status: null, sentAt: null, dispatchedAt: null };

test('an Operator adds a Save the Date to a current Event whose Invitation has not gone out', () => {
  assert.equal(extraSaveTheDateRejection(event, [invitation], NOW), null);
});

test('not on Classic, an unpublished, undated or past Event', () => {
  assert.notEqual(extraSaveTheDateRejection({ ...event, messagePlan: 'classic' }, [], NOW), null);
  assert.notEqual(extraSaveTheDateRejection({ ...event, status: 'draft' }, [], NOW), null);
  assert.notEqual(extraSaveTheDateRejection({ ...event, eventDate: null }, [], NOW), null);
  assert.notEqual(
    extraSaveTheDateRejection({ ...event, eventDate: '2026-09-01T00:00:00Z' }, [], NOW),
    null,
  );
});

test('at most one, and never once the Invitation has gone out', () => {
  assert.notEqual(
    extraSaveTheDateRejection(event, [invitation, { scheduleTypeKey: 'save_the_date', status: null }], NOW),
    null,
  );
  assert.notEqual(
    extraSaveTheDateRejection(event, [{ ...invitation, dispatchedAt: '2026-09-30T08:00:00Z' }], NOW),
    null,
  );
  assert.notEqual(extraSaveTheDateRejection(event, [{ ...invitation, status: 'sent' }], NOW), null);
});

test('the row is undated, to everyone who has not declined, locked while the Event cannot send', () => {
  assert.deepEqual(extraSaveTheDateRow(event), {
    scheduled_date: null,
    target_status: 'not_declined',
    wording: 'kululu',
    attachment: 'none',
    status: null,
  });
  assert.equal(extraSaveTheDateRow({ ...event, canCreateSchedules: false }).status, 'disabled');
});
