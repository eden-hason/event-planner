import { test } from 'node:test';
import assert from 'node:assert/strict';

import { saveTheDateOrderIssue } from './save-the-date';

const DAY_1 = '2026-10-01T07:00:00.000Z';
const DAY_10 = '2026-10-10T07:00:00.000Z';
const DAY_20 = '2026-10-20T07:00:00.000Z';

test('a Save the Date must be due before a dated Invitation', () => {
  const siblings = [{ scheduleTypeKey: 'invitation', scheduledDate: DAY_10 }];
  assert.equal(
    saveTheDateOrderIssue({ scheduleTypeKey: 'save_the_date', scheduledDate: DAY_1, siblings }),
    null,
  );
  assert.equal(
    saveTheDateOrderIssue({ scheduleTypeKey: 'save_the_date', scheduledDate: DAY_20, siblings }),
    'save_the_date_after_invitation',
  );
  assert.equal(
    saveTheDateOrderIssue({ scheduleTypeKey: 'save_the_date', scheduledDate: DAY_10, siblings }),
    'save_the_date_after_invitation',
  );
});

test('an Invitation must be due after a dated Save the Date', () => {
  const siblings = [{ scheduleTypeKey: 'save_the_date', scheduledDate: DAY_10 }];
  assert.equal(
    saveTheDateOrderIssue({ scheduleTypeKey: 'invitation', scheduledDate: DAY_20, siblings }),
    null,
  );
  assert.equal(
    saveTheDateOrderIssue({ scheduleTypeKey: 'invitation', scheduledDate: DAY_1, siblings }),
    'invitation_before_save_the_date',
  );
});

test('an undated other half, or another type, is never judged', () => {
  assert.equal(
    saveTheDateOrderIssue({
      scheduleTypeKey: 'save_the_date',
      scheduledDate: DAY_20,
      siblings: [{ scheduleTypeKey: 'invitation', scheduledDate: null }],
    }),
    null,
  );
  assert.equal(
    saveTheDateOrderIssue({
      scheduleTypeKey: 'follow_up',
      scheduledDate: DAY_1,
      siblings: [{ scheduleTypeKey: 'save_the_date', scheduledDate: DAY_10 }],
    }),
    null,
  );
});
