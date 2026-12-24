'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Image from 'next/image';
import { IconBrandWhatsapp, IconReplace } from '@tabler/icons-react';
import { addYears, format, parseISO } from 'date-fns';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { israelToday } from '@/lib/date-time';
import { cn } from '@/lib/utils';
import { MomentsOrderFormSchema, type MomentsOrderFormValues } from '../schemas';
import { buildOrderWhatsAppUrl } from '../utils/order-message';
import { MOMENTS_SAMPLES } from '../utils/samples';
import { MOMENTS_STYLES } from '../utils/styles';
import { MomentsPrice } from './moments-price';
import { useStyleSelection } from './style-context';

const CONTROL =
  'h-auto rounded-[14px] border-foreground/18 bg-app-shell px-[18px] py-[15px] text-[17px] md:text-[17px]';

/** The chosen style, with its picture and the price, beside the order form */
export function OrderStyleSummary() {
  const { style } = useStyleSelection();
  return (
    <div className="flex items-center gap-4">
      <div className="relative aspect-[9/16] w-[88px] shrink-0 overflow-hidden rounded-[16px] bg-primary-tint min-[761px]:w-[140px] min-[761px]:rounded-[20px]">
        {/* All stacked, so a new choice cross-fades. Decorative: the name is beside it */}
        {MOMENTS_STYLES.map(({ id }) => (
          <Image
            key={id}
            src={MOMENTS_SAMPLES[id].poster}
            alt=""
            fill
            sizes="(max-width: 760px) 88px, 140px"
            className={cn(
              'object-cover transition-opacity duration-500',
              id !== style.id && 'opacity-0',
            )}
          />
        ))}
      </div>
      <div className="flex min-w-0 flex-col items-start gap-2.5">
        {/* The price takes its own line on a phone, where the two do not fit in one */}
        <p className="flex flex-col gap-x-1 rounded-[20px] bg-primary-tint px-4 py-2.5 text-[15px] font-medium text-primary-strong min-[761px]:flex-row min-[761px]:rounded-full">
          {style.name}
          <span aria-hidden className="max-[760px]:hidden">
            ·
          </span>
          <MomentsPrice />
        </p>
        {/* A link, so the browser's back button returns to the form, still filled in */}
        <Button
          asChild
          variant="outline"
          className="h-11 gap-2 rounded-full border-foreground/18 bg-card px-4 text-[15px] font-normal"
        >
          <a href="#styles">
            <IconReplace aria-hidden className="size-[18px]" stroke={1.8} />
            החלפת סגנון
          </a>
        </Button>
      </div>
    </div>
  );
}

interface OrderFieldProps {
  name: keyof MomentsOrderFormValues;
  label: string;
  placeholder: string;
  /** A phone number: phone keypad, autofill, and digits that read left to right */
  isPhone?: boolean;
  className?: string;
}

function OrderField({
  name,
  label,
  placeholder,
  isPhone,
  className,
}: OrderFieldProps) {
  return (
    <FormField<MomentsOrderFormValues>
      name={name}
      render={({ field }) => (
        <FormItem className={cn('content-start', className)}>
          <FormLabel className="text-[15px] leading-normal">{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              type={isPhone ? 'tel' : 'text'}
              inputMode={isPhone ? 'tel' : undefined}
              autoComplete={isPhone ? 'tel' : 'off'}
              dir={isPhone ? 'ltr' : undefined}
              placeholder={placeholder}
              className={cn(CONTROL, isPhone && 'text-right')}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** The wedding date, picked from a calendar that starts today and jumps by month and year */
function WeddingDateField({ className }: { className?: string }) {
  const today = parseISO(israelToday());
  return (
    <FormField<MomentsOrderFormValues>
      name="weddingDate"
      render={({ field }) => (
        <FormItem className={cn('content-start', className)}>
          <FormLabel className="text-[15px] leading-normal">תאריך החתונה</FormLabel>
          <FormControl>
            <DatePicker
              ref={field.ref}
              onBlur={field.onBlur}
              date={field.value ? parseISO(field.value) : undefined}
              // Picking the chosen day again would clear it; keep it instead.
              onDateChange={(date) => date && field.onChange(format(date, 'yyyy-MM-dd'))}
              placeholder="בחרו תאריך"
              displayFormat="dd.MM.yyyy"
              disabledDays={{ before: today }}
              captionLayout="dropdown"
              startMonth={today}
              endMonth={addYears(today, 5)}
              className={cn(CONTROL, 'has-[>svg]:px-[18px]')}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * The order form. Nothing is stored: a valid order opens Kululu's WhatsApp with
 * the message typed in, and the team takes it from there.
 */
export function OrderForm() {
  const { style } = useStyleSelection();
  const form = useForm<MomentsOrderFormValues>({
    resolver: zodResolver(MomentsOrderFormSchema),
    defaultValues: { brideName: '', groomName: '', weddingDate: '', phone: '' },
  });

  const openWhatsApp = (values: MomentsOrderFormValues) => {
    const url = buildOrderWhatsAppUrl({ ...values, style: style.id });
    // Not `noopener`: with it, window.open returns null even when it worked,
    // and a blocked tab could not be told apart.
    const tab = window.open(url, '_blank');
    if (tab) tab.opener = null;
    // In-app browsers, Instagram's among them, block new tabs.
    else window.location.assign(url);
  };

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(openWhatsApp)}
        className="flex min-w-0 flex-[1_1_440px] flex-col gap-[18px] self-center"
      >
        <div className="flex flex-wrap gap-4">
          <OrderField name="brideName" label="שם הכלה (באנגלית)" placeholder="Noa" className="flex-[1_1_180px]" />
          <OrderField name="groomName" label="שם החתן (באנגלית)" placeholder="Itay" className="flex-[1_1_180px]" />
        </div>
        <div className="flex flex-wrap gap-4">
          <WeddingDateField className="flex-[1_1_180px]" />
          <OrderField
            name="phone"
            label="מספר טלפון"
            placeholder="050-0000000"
            isPhone
            className="flex-[1_1_180px]"
          />
        </div>
        <Button type="submit" className="h-auto min-h-[58px] cursor-pointer gap-2.5 rounded-full text-lg">
          <IconBrandWhatsapp className="size-6" stroke={1.8} aria-hidden="true" />
          לביצוע הזמנה
        </Button>
      </form>
    </Form>
  );
}
