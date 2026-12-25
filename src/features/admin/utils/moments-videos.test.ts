import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { coupleMessage } from '@/features/moments/utils/video-messages';
import { megabytes, momentsDownloadsLabel, momentsVideoState } from './moments-videos';

const AT = '2026-12-25T10:00:00Z';

describe('momentsVideoState', () => {
  it('follows publishing, and turned off outranks it', () => {
    assert.equal(momentsVideoState({ publishedAt: null, disabledAt: null }), 'in-progress');
    assert.equal(momentsVideoState({ publishedAt: AT, disabledAt: null }), 'ready');
    assert.equal(momentsVideoState({ publishedAt: AT, disabledAt: AT }), 'off');
  });
});

describe('momentsDownloadsLabel', () => {
  const label = (published: boolean, music: boolean, noMusic: boolean) =>
    momentsDownloadsLabel({
      publishedAt: published ? AT : null,
      musicDownloadedAt: music ? AT : null,
      noMusicDownloadedAt: noMusic ? AT : null,
    });

  it('names what was saved', () => {
    assert.equal(label(false, true, true), 'עוד לא פורסם');
    assert.equal(label(true, false, false), 'עוד לא הורידו');
    assert.equal(label(true, true, false), 'רק עם מוזיקה');
    assert.equal(label(true, false, true), 'רק בלי מוזיקה');
    assert.equal(label(true, true, true), 'שתי הגרסאות');
  });
});

it('writes a file size the way the form shows it', () => {
  assert.equal(megabytes(13_002_342), '12.4MB');
});

it('writes the couple by what their page shows', () => {
  const couple = { brideName: 'Noa', groomName: 'Itay' };
  assert.match(coupleMessage({ ...couple, isReady: false }, 'LINK'), /^היי Noa ו-Itay, התחלנו .*:\nLINK$/);
  assert.match(coupleMessage({ ...couple, isReady: true }, 'LINK'), /^היי Noa ו-Itay, הסרטון שלכם מוכן! .*:\nLINK$/);
});
