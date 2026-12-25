import assert from 'node:assert/strict';
import { it } from 'node:test';
import { downloadDevice } from './device';

it('tells the three kinds of device apart', () => {
  assert.equal(downloadDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5), 'ios');
  assert.equal(downloadDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), 'ios');
  assert.equal(downloadDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0), 'desktop');
  assert.equal(downloadDevice('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 5), 'android');
});
