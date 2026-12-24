import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { KULULU_WHATSAPP_NUMBER } from '@/lib/config/contact';
import type { MomentsOrder } from '../types';
import { buildOrderMessage, buildOrderWhatsAppUrl } from './order-message';

const order: MomentsOrder = {
  style: 'envelope',
  brideName: ' הני ',
  groomName: 'אלירם & Co',
  weddingDate: '2027-09-16',
  // Already as it prints: libphonenumber does not load under the test runner.
  phone: '050-1234567',
};

describe('buildOrderMessage', () => {
  it('names the style, both names, the date, the phone number and the price', () => {
    assert.equal(
      buildOrderMessage(order),
      [
        '🎬 הזמנת סרטון Save the Date',
        '',
        'סגנון: מעטפה וסרט',
        'שם הכלה: הני',
        'שם החתן: אלירם & Co',
        'תאריך החתונה: 16.09.2027',
        'טלפון: 050-1234567',
        'מחיר: 100 ₪',
      ].join('\n'),
    );
  });
});

describe('buildOrderWhatsAppUrl', () => {
  it("opens Kululu's chat with the whole message intact", () => {
    const url = new URL(buildOrderWhatsAppUrl(order));
    assert.equal(url.searchParams.get('phone'), KULULU_WHATSAPP_NUMBER);
    assert.equal(url.searchParams.get('text'), buildOrderMessage(order));
  });
});
