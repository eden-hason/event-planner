import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatWeddingDate } from './wedding-date';

describe('formatWeddingDate', () => {
  it('writes the date day first', () => {
    assert.equal(formatWeddingDate('2027-09-16'), '16.09.2027');
  });
});
