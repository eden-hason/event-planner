import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-stripping test runner requires the source extension
import { buildRoundRoster } from './round-roster.ts';

type Outcome = 'no_answer' | 'confirmed' | 'declined' | 'not_connected' | 'wrong_person';

const guest = (id: string, rsvp_status = 'pending') => ({ id, rsvp_status });
const log = (guest_id: string, outcome: Outcome | null = null) => ({ guest_id, outcome });

const ids = (entries: { guest: { id: string } }[]) => entries.map((entry) => entry.guest.id).sort();

const build = (over: Partial<Parameters<typeof buildRoundRoster>[0]>) =>
  buildRoundRoster({
    guests: [],
    logs: [],
    targetStatus: 'pending',
    open: true,
    outsidePackage: new Set<string>(),
    ...over,
  });

test('a Guest still matching the target and not yet called stays in the round', () => {
  const roster = build({ guests: [guest('a')], logs: [log('a')] });
  assert.deepEqual(ids(roster.members), ['a']);
  assert.deepEqual(roster.answeredOnOwn, []);
});

test('a Guest not yet called who answered on their own leaves the calls to make', () => {
  const roster = build({ guests: [guest('a', 'confirmed')], logs: [log('a')] });
  assert.deepEqual(roster.members, []);
  assert.deepEqual(ids(roster.answeredOnOwn), ['a']);
});

test('a Guest the round called stays, whatever their RSVP did after', () => {
  const roster = build({
    guests: [guest('a', 'confirmed'), guest('b', 'declined')],
    logs: [log('a', 'no_answer'), log('b', 'declined')],
  });
  assert.deepEqual(ids(roster.members), ['a', 'b']);
  assert.deepEqual(roster.answeredOnOwn, []);
});

test('a Guest who did not answer is not offered again: they keep their outcome', () => {
  const roster = build({ guests: [guest('a')], logs: [log('a', 'no_answer')] });
  assert.equal(roster.members[0].log?.outcome, 'no_answer');
});

test('while open, a Guest who comes to match the target joins with no log yet', () => {
  const roster = build({ guests: [guest('a'), guest('new')], logs: [log('a')] });
  assert.deepEqual(ids(roster.members), ['a', 'new']);
  assert.equal(roster.members.find((entry) => entry.guest.id === 'new')?.log, null);
});

test('a newcomer outside the Record Package does not join', () => {
  const roster = build({ guests: [guest('new')], outsidePackage: new Set(['new']) });
  assert.deepEqual(roster.members, []);
});

test('nobody joins when the Record Package could not be worked out', () => {
  const roster = build({ guests: [guest('a'), guest('new')], logs: [log('a')], outsidePackage: null });
  assert.deepEqual(ids(roster.members), ['a']);
});

test('a complete round takes no newcomers', () => {
  const roster = build({ guests: [guest('a'), guest('new')], logs: [log('a', 'confirmed')], open: false });
  assert.deepEqual(ids(roster.members), ['a']);
});

test('a Guest who does not match the target does not join', () => {
  const roster = build({ guests: [guest('a', 'declined')] });
  assert.deepEqual(roster.members, []);
});

test('the target is read the way the send engine reads it', () => {
  const roster = build({
    guests: [guest('p'), guest('c', 'confirmed'), guest('d', 'declined')],
    targetStatus: 'not_declined',
  });
  assert.deepEqual(ids(roster.members), ['c', 'p']);
});

test('no target is everyone', () => {
  const roster = build({ guests: [guest('p'), guest('d', 'declined')], targetStatus: null });
  assert.deepEqual(ids(roster.members), ['d', 'p']);
});
