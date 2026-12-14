import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConversationId } from '@/features/confirmation/utils/conversation-ids';
import {
  calendarReplyBody,
  calendarReplyPayload,
  isCalendarReplyLabel,
  parseCalendarReplyPayload,
} from './calendar-reply';

test('a calendar payload carries the short code there and back', () => {
  assert.equal(calendarReplyPayload('aB3xY9'), 'kcal1|aB3xY9');
  assert.equal(parseCalendarReplyPayload(calendarReplyPayload('aB3xY9')), 'aB3xY9');
});

test('anything else is not a calendar payload', () => {
  for (const payload of [
    null,
    undefined,
    '',
    'הוספה ליומן',
    'kcal1|',
    'kcal1|aB3xY9|extra',
    'kcal1|a b',
    'kcal2|aB3xY9',
    'kc1|0123456789abcdef|yes',
  ]) {
    assert.equal(parseCalendarReplyPayload(payload), null, String(payload));
  }
});

test('a calendar payload is never read as a Confirmation Conversation tap', () => {
  assert.equal(parseConversationId(calendarReplyPayload('aB3xY9')), null);
});

test('the button label is matched exactly, spacing aside', () => {
  assert.ok(isCalendarReplyLabel('הוספה ליומן'));
  assert.ok(isCalendarReplyLabel('  הוספה   ליומן '));
  assert.ok(!isCalendarReplyLabel('להוספה ליומן'));
  assert.ok(!isCalendarReplyLabel('נגיע בשמחה'));
});

test('the answer links to the Save the Date page on its own line', () => {
  assert.equal(
    calendarReplyBody('https://kulu-lu.com/', 'aB3xY9'),
    'להוספת האירוע ליומן לחצו על הקישור 👇\nhttps://kulu-lu.com/s/aB3xY9',
  );
});
