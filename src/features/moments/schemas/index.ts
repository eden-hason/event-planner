import { z } from 'zod';
import { israelToday } from '@/lib/date-time';
import { isValidPhone } from '@/lib/phone';

export const coupleName = (required: string) =>
  z.string().trim().min(1, required).max(60, 'עד 60 תווים');

/**
 * The order form. The style is not a field: it comes from the style picker.
 * The limits keep the WhatsApp link a sensible length.
 */
export const MomentsOrderFormSchema = z.object({
  brideName: coupleName('כתבו את שם הכלה באנגלית'),
  groomName: coupleName('כתבו את שם החתן באנגלית'),
  /** YYYY-MM-DD, from the date picker */
  weddingDate: z
    .string()
    .min(1, 'בחרו את תאריך החתונה')
    .refine((value) => !value || value >= israelToday(), 'התאריך הזה כבר עבר'),
  phone: z
    .string()
    .trim()
    .min(1, 'כתבו מספר טלפון')
    .refine((value) => !value || isValidPhone(value), 'מספר הטלפון לא תקין'),
});

export type MomentsOrderFormValues = z.infer<typeof MomentsOrderFormSchema>;
