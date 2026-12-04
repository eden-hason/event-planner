import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitEventsPageCards, type EventsPageCard } from './events-page';

const card = (id: string, daysLeft: number | null): EventsPageCard => ({
  id,
  title: id,
  date: daysLeft === null ? null : '2027-01-01',
  daysLeft,
  shared: false,
});

test('upcoming Events come soonest first, undated last, today counts as upcoming', () => {
  const { upcoming } = splitEventsPageCards([card('later', 40), card('undated', null), card('today', 0)]);
  assert.deepEqual(upcoming.map((c) => c.id), ['today', 'later', 'undated']);
});

test('past Events go under their own heading, most recent first', () => {
  const { upcoming, past } = splitEventsPageCards([card('long-ago', -300), card('soon', 3), card('yesterday', -1)]);
  assert.deepEqual(upcoming.map((c) => c.id), ['soon']);
  assert.deepEqual(past.map((c) => c.id), ['yesterday', 'long-ago']);
});
