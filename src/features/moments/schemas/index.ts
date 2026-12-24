import { z } from 'zod';
import { israelToday } from '@/lib/date-time';
import { isValidPhone } from '@/lib/phone';
import { parseWeddingDate } from '../utils/wedding-date';

const name = (required: string) =>
  z.string().trim().min(1, required).max(60, 'עד 60 תווים');

/**
 * The order form. The style is not a field: it comes from the style picker.
 * The limits keep the WhatsApp link a sensible length.
 */
export const MomentsOrderFormSchema = z.object({
  brideName: name('כתבו את שם הכלה'),
  groomName: name('כתבו את שם החתן'),
  weddingDate: z
    .string()
    .trim()
    .min(1, 'כתבו את תאריך החתונה')
    .superRefine((value, ctx) => {
      if (!value) return;
      const date = parseWeddingDate(value);
      if (!date) {
        ctx.addIssue({ code: 'custom', message: 'כתבו תאריך מלא, למשל 16.09.2027' });
      } else if (date < israelToday()) {
        ctx.addIssue({ code: 'custom', message: 'התאריך הזה כבר עבר' });
      }
    }),
  phone: z
    .string()
    .trim()
    .min(1, 'כתבו מספר טלפון')
    .refine((value) => !value || isValidPhone(value), 'מספר הטלפון לא תקין'),
});

export type MomentsOrderFormValues = z.infer<typeof MomentsOrderFormSchema>;
