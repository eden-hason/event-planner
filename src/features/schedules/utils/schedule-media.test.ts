import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  followUpChoiceDropsOwnImage,
  followUpMediaChoice,
  followUpMediaChoices,
  followUpMediaSave,
  followUpsOnEventImage,
  invitationMediaSummary,
} from './schedule-media';

const OWN = 'https://cdn.test/follow-up.jpg';
const EVENT = 'https://cdn.test/invitation.jpg';

describe('followUpMediaChoice', () => {
  it('reads the stored attachment and own image', () => {
    assert.equal(followUpMediaChoice({ attachment: 'image', ownImageUrl: null }), 'event_image');
    assert.equal(followUpMediaChoice({ attachment: 'image', ownImageUrl: '  ' }), 'event_image');
    assert.equal(followUpMediaChoice({ attachment: 'image', ownImageUrl: OWN }), 'own_image');
    assert.equal(followUpMediaChoice({ attachment: 'none', ownImageUrl: OWN }), 'none');
    assert.equal(followUpMediaChoice({ attachment: null, ownImageUrl: null }), 'none');
  });
});

describe('followUpMediaChoices', () => {
  it('offers the invitation image only while the Event has one', () => {
    const stored = { attachment: 'none' as const, ownImageUrl: null };
    assert.deepEqual(followUpMediaChoices({ stored, eventImageUrl: EVENT }), [
      'event_image',
      'own_image',
      'none',
    ]);
    assert.deepEqual(followUpMediaChoices({ stored, eventImageUrl: null }), ['own_image', 'none']);
  });

  it('keeps the saved invitation image choice listed once its file is gone', () => {
    assert.deepEqual(
      followUpMediaChoices({
        stored: { attachment: 'image', ownImageUrl: null },
        eventImageUrl: null,
      }),
      ['event_image', 'own_image', 'none'],
    );
  });
});

describe('followUpMediaSave', () => {
  it('clears the own image to choose the invitation image', () => {
    assert.deepEqual(followUpMediaSave('event_image', { attachment: 'image', ownImageUrl: OWN }), {
      ownImageUrl: null,
      attachment: 'image',
    });
    assert.deepEqual(followUpMediaSave('event_image', { attachment: 'none', ownImageUrl: null }), {
      attachment: 'image',
    });
  });

  it('picks a stored own image, or waits for the upload', () => {
    assert.deepEqual(followUpMediaSave('own_image', { attachment: 'none', ownImageUrl: OWN }), {
      attachment: 'image',
    });
    assert.equal(followUpMediaSave('own_image', { attachment: 'image', ownImageUrl: null }), null);
  });

  it('keeps the own image stored behind none', () => {
    assert.deepEqual(followUpMediaSave('none', { attachment: 'image', ownImageUrl: OWN }), {
      attachment: 'none',
    });
  });
});

describe('followUpChoiceDropsOwnImage', () => {
  it('is true only when the invitation image replaces an own one', () => {
    assert.equal(followUpChoiceDropsOwnImage('event_image', { attachment: 'image', ownImageUrl: OWN }), true);
    assert.equal(followUpChoiceDropsOwnImage('event_image', { attachment: 'none', ownImageUrl: OWN }), true);
    assert.equal(followUpChoiceDropsOwnImage('event_image', { attachment: 'image', ownImageUrl: null }), false);
    assert.equal(followUpChoiceDropsOwnImage('none', { attachment: 'image', ownImageUrl: OWN }), false);
  });
});

describe('followUpsOnEventImage', () => {
  const fu = { scheduleTypeKey: 'follow_up', status: 'scheduled', attachment: 'image' as const };

  it('counts the open Follow-ups that send the Event image', () => {
    assert.equal(
      followUpsOnEventImage([
        fu,
        { ...fu, ownImageUrl: OWN },
        { ...fu, attachment: 'none' },
        { ...fu, status: 'sent' },
        { ...fu, dispatchedAt: '2026-12-01T10:00:00Z' },
        { ...fu, scheduleTypeKey: 'invitation' },
        fu,
      ]),
      2,
    );
    assert.equal(followUpsOnEventImage([]), 0);
  });
});

describe('invitationMediaSummary', () => {
  it('reads the Invitation, sent or not', () => {
    const invitation = { id: 'inv', scheduleTypeKey: 'invitation', status: 'scheduled', attachment: 'video' as const };
    assert.deepEqual(invitationMediaSummary([invitation]), {
      scheduleId: 'inv',
      attachment: 'video',
      sent: false,
    });
    assert.deepEqual(invitationMediaSummary([{ ...invitation, attachment: null, status: 'sent' }]), {
      scheduleId: 'inv',
      attachment: 'none',
      sent: true,
    });
    assert.equal(
      invitationMediaSummary([{ ...invitation, scheduleTypeKey: 'follow_up' }]),
      null,
    );
  });
});
