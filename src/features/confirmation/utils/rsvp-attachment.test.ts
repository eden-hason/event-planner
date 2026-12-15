import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rsvpAttachment } from './rsvp-attachment';

const IMAGE = 'https://cdn.example.com/invitation.jpg';
const VIDEO = 'https://cdn.example.com/invitation.mp4';
const base = {
  messagePlan: 'current',
  scheduleTypeKey: 'invitation',
  attachment: 'image',
  imageUrl: IMAGE,
  videoUrl: VIDEO,
};

test('an Invitation shows what it attached, image or video', () => {
  assert.deepEqual(rsvpAttachment(base), { type: 'image', url: IMAGE });
  assert.deepEqual(rsvpAttachment({ ...base, attachment: 'video' }), { type: 'video', url: VIDEO });
  assert.equal(rsvpAttachment({ ...base, attachment: 'none' }), null);
});

test('a Follow-up never shows the video', () => {
  assert.deepEqual(rsvpAttachment({ ...base, scheduleTypeKey: 'follow_up' }), { type: 'image', url: IMAGE });
  assert.equal(rsvpAttachment({ ...base, scheduleTypeKey: 'follow_up', attachment: 'video' }), null);
});

test('a Follow-up shows its own image when it has one, else the Event\'s', () => {
  const OWN = 'https://cdn.example.com/follow-up.jpg';
  const followUp = { ...base, scheduleTypeKey: 'follow_up' };
  assert.deepEqual(rsvpAttachment({ ...followUp, ownImageUrl: OWN }), { type: 'image', url: OWN });
  assert.deepEqual(rsvpAttachment({ ...followUp, ownImageUrl: OWN, imageUrl: null }), {
    type: 'image',
    url: OWN,
  });
  assert.deepEqual(rsvpAttachment({ ...followUp, ownImageUrl: null }), { type: 'image', url: IMAGE });
  // The Invitation never reads an own image: its media is the Event's.
  assert.deepEqual(rsvpAttachment({ ...base, ownImageUrl: OWN }), { type: 'image', url: IMAGE });
});

test('a medium the Event no longer has shows nothing, never the other one', () => {
  assert.equal(rsvpAttachment({ ...base, imageUrl: null }), null);
  assert.equal(rsvpAttachment({ ...base, attachment: 'video', videoUrl: '' }), null);
});

test('Classic, and the Reminder and Thank You, show nothing here', () => {
  assert.equal(rsvpAttachment({ ...base, messagePlan: 'classic', scheduleTypeKey: 'confirmation' }), null);
  assert.equal(rsvpAttachment({ ...base, messagePlan: null }), null);
  assert.equal(rsvpAttachment({ ...base, scheduleTypeKey: 'event_reminder' }), null);
});
