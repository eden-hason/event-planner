import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-stripping test runner requires the source extension
import { normalizeShortCode } from './short-code.ts';

test('a clean short code is left alone', () => {
  assert.equal(normalizeShortCode('UZUFM6'), 'UZUFM6');
});

test('the stray placeholder from the mis-registered buttons is dropped, decoded or not', () => {
  assert.equal(normalizeShortCode('%7B%7B1%7D%7DUZUFM6'), 'UZUFM6');
  assert.equal(normalizeShortCode('%7b%7b1%7d%7dUZUFM6'), 'UZUFM6');
  assert.equal(normalizeShortCode('{{1}}UZUFM6'), 'UZUFM6');
  assert.equal(normalizeShortCode('{{1}}{{1}}UZUFM6'), 'UZUFM6');
});

test('a placeholder that is not at the start is not touched', () => {
  assert.equal(normalizeShortCode('UZU{{1}}FM6'), 'UZU{{1}}FM6');
});
