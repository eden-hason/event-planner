import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ZodType } from 'zod';

import { addCalendarDays, israelToday } from '@/lib/date-time';
import { MomentsOrderFormSchema } from './index';

const typed = (iso: string) => iso.split('-').reverse().join('.');
const valid = {
  brideName: 'הני',
  groomName: 'אלירם',
  weddingDate: typed(addCalendarDays(israelToday(), 200)),
};

const withoutPhone = MomentsOrderFormSchema.omit({ phone: true });

// libphonenumber's metadata does not load under the test runner, so every phone
// number is refused here; only a missing one is asserted.
const failingFields = (values: unknown, schema: ZodType = withoutPhone) =>
  schema.safeParse(values).error?.issues.map((issue) => issue.path[0]) ?? [];

describe('MomentsOrderFormSchema', () => {
  it('takes a complete order', () => {
    assert.deepEqual(failingFields(valid), []);
  });

  it('requires the names, the date and a phone number, one error each', () => {
    assert.deepEqual(
      failingFields(
        { brideName: ' ', groomName: '', weddingDate: '', phone: '' },
        MomentsOrderFormSchema,
      ),
      ['brideName', 'groomName', 'weddingDate', 'phone'],
    );
  });

  it('takes a wedding today but not one that has passed', () => {
    const today = israelToday();
    assert.deepEqual(failingFields({ ...valid, weddingDate: typed(today) }), []);
    assert.deepEqual(
      failingFields({ ...valid, weddingDate: typed(addCalendarDays(today, -1)) }),
      ['weddingDate'],
    );
  });
});
