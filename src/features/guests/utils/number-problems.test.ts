import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNumberProblem, stopsSending, toNumberProblemMap } from './number-problems';
import { scopeToGuestIssue } from './guest-health';

describe('Number Problems', () => {
  it('knows the three states and nothing else', () => {
    assert.ok(isNumberProblem('dead_number'));
    assert.ok(isNumberProblem('wrong_person'));
    assert.ok(isNumberProblem('unreachable_by_message'));
    assert.ok(!isNumberProblem('no_phone'));
    assert.ok(!isNumberProblem(null));
  });

  it('keys the rule\'s rows by guest, dropping a state it does not know', () => {
    const map = toNumberProblemMap([
      { guest_id: 'a', problem: 'dead_number' },
      { guest_id: 'b', problem: 'unreachable_by_message' },
      { guest_id: 'c', problem: 'something_new' },
      { guest_id: 'd', problem: null },
    ]);
    assert.deepEqual([...map], [
      ['a', 'dead_number'],
      ['b', 'unreachable_by_message'],
    ]);
  });

  it('stops sending to a Dead Number and a Wrong Person, never to Unreachable by Message', () => {
    assert.ok(stopsSending('dead_number'));
    assert.ok(stopsSending('wrong_person'));
    assert.ok(!stopsSending('unreachable_by_message'));
    assert.ok(!stopsSending(null));
    assert.ok(!stopsSending(undefined));
  });

  it('scopes the guest list to the records with a Number Problem', () => {
    const guests = [{ id: 'a' }, { id: 'b' }, { id: 'c' }] as Parameters<typeof scopeToGuestIssue>[0];
    const scoped = scopeToGuestIssue(guests, 'numbers', new Set(['c', 'a']));
    assert.deepEqual(scoped.map((g) => g.id), ['a', 'c']);
  });
});
