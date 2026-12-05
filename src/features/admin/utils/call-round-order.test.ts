import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { NumberProblem } from '@/features/guests/types';
import { orderCallRoundRows } from './call-round-order';

const row = (name: string, outcome: string | null = null, numberProblem: NumberProblem | null = null) => ({
  name,
  outcome,
  numberProblem,
});

describe('orderCallRoundRows', () => {
  it('skips a Dead Number or a Wrong Person this round has not called', () => {
    const { worklist, skipped } = orderCallRoundRows([
      row('Dana', null, 'dead_number'),
      row('Avi', null, 'wrong_person'),
      row('Gil'),
    ]);
    assert.deepEqual(skipped.map((r) => r.name), ['Avi', 'Dana']);
    assert.deepEqual(worklist.map((r) => r.name), ['Gil']);
  });

  it('keeps one this round already called, so the outcome shows and can be undone', () => {
    const { worklist, skipped } = orderCallRoundRows([row('Dana', 'not_connected', 'dead_number')]);
    assert.equal(skipped.length, 0);
    assert.deepEqual(worklist.map((r) => r.name), ['Dana']);
  });

  it('puts the Unreachable by Message first, then the rest not yet called, then the called', () => {
    const { worklist } = orderCallRoundRows([
      row('Called', 'no_answer'),
      row('Beni'),
      row('Unreachable called', 'confirmed', 'unreachable_by_message'),
      row('Zohar', null, 'unreachable_by_message'),
      row('Amit'),
    ]);
    assert.deepEqual(worklist.map((r) => r.name), [
      'Zohar',
      'Amit',
      'Beni',
      'Called',
      'Unreachable called',
    ]);
  });
});
