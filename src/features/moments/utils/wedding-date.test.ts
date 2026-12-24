import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatWeddingDate, parseWeddingDate } from './wedding-date';

describe('parseWeddingDate', () => {
  it('reads the ways people type a date, day first', () => {
    for (const text of [
      '16.09.2027', '16.9.2027', '16/9/27', '16-09-2027', '16,09,2027',
      '16 09 2027', ' 16. 9. 2027 ', '16092027', '160927',
    ]) {
      assert.equal(parseWeddingDate(text), '2027-09-16', text);
    }
  });

  it('refuses what is not a full, real date', () => {
    for (const text of ['', 'ספטמבר', '16.09', '31.02.2027', '16.13.2027', '0.1.2027', '29.02.2027']) {
      assert.equal(parseWeddingDate(text), null, text);
    }
    assert.equal(parseWeddingDate('29.02.2028'), '2028-02-29');
  });
});

describe('formatWeddingDate', () => {
  it('writes every accepted form the same way', () => {
    assert.equal(formatWeddingDate('16/9/27'), '16.09.2027');
  });
});
