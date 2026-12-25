import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fitFontSize, videoFileName } from './video-names';

describe('videoFileName', () => {
  it('names each version after the couple', () => {
    assert.equal(videoFileName('Noa', 'Itay', 'music'), 'noa-itay-save-the-date.mp4');
    assert.equal(videoFileName('Noa', 'Itay', 'no-music'), 'noa-itay-save-the-date-no-music.mp4');
  });

  it('keeps only plain letters, digits and hyphens', () => {
    assert.equal(
      videoFileName(' Zoë Ann ', "D'Angelo/..", 'music'),
      'zoe-ann-dangelo-save-the-date.mp4',
    );
  });

  it('falls back when no Latin letter is left', () => {
    assert.equal(videoFileName('נועה', 'איתי', 'music'), 'save-the-date.mp4');
  });
});

describe('fitFontSize', () => {
  it('sizes by the longest line', () => {
    assert.equal(fitFontSize(['Alexandra', '& Christopher'], 32, 72), 'clamp(32px, 12.82cqi, 72px)');
  });
});
