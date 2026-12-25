import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isMomentsVideoPath, redactMomentsVideoCode } from './video-path';

describe('the delivery page address', () => {
  it('is told apart from the sales page', () => {
    assert.equal(isMomentsVideoPath('/moments/abc123'), true);
    assert.equal(isMomentsVideoPath('/en/moments/abc123'), true);
    assert.equal(isMomentsVideoPath('/moments'), false);
    assert.equal(isMomentsVideoPath('/moments/'), false);
  });

  it('loses its code and nothing else', () => {
    assert.equal(
      redactMomentsVideoCode('https://kulu-lu.com/moments/abc123?a=1'),
      'https://kulu-lu.com/moments/[code]?a=1',
    );
    assert.equal(redactMomentsVideoCode('https://kulu-lu.com/moments'), 'https://kulu-lu.com/moments');
  });
});
