'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MomentsVideoFormSchema, type MomentsVideoFormValues } from '@/features/moments/schemas/video';
import { DEFAULT_STYLE_ID, MOMENTS_STYLES } from '@/features/moments/utils/styles';

const EMPTY: MomentsVideoFormValues = {
  brideName: '',
  groomName: '',
  weddingDate: '',
  style: DEFAULT_STYLE_ID,
  phone: '',
};

const TEXT_FIELDS = {
  brideName: { label: 'שם הכלה (באנגלית)', type: 'text', placeholder: 'Noa' },
  groomName: { label: 'שם החתן (באנגלית)', type: 'text', placeholder: 'Itay' },
  weddingDate: { label: 'תאריך החתונה', type: 'date', placeholder: undefined },
  phone: { label: 'מספר טלפון', type: 'tel', placeholder: '050-0000000' },
} as const;

function TextField({ name, className }: { name: keyof typeof TEXT_FIELDS; className?: string }) {
  const { label, type, placeholder } = TEXT_FIELDS[name];
  return (
    <FormField<MomentsVideoFormValues>
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              type={type}
              placeholder={placeholder}
              autoComplete="off"
              dir="ltr"
              className="h-11 text-right"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * An order's details. The save button of a video that exists shows only once
 * something has changed, so it is never confused with publishing.
 */
export function MomentsVideoForm({
  values,
  pending,
  onSave,
}: {
  /** Absent for a new video */
  values?: MomentsVideoFormValues;
  pending: boolean;
  onSave: (values: MomentsVideoFormValues) => void;
}) {
  // `values` rather than defaults: after a save the refreshed details come back
  // as the new starting point, and the form is clean again.
  const form = useForm<MomentsVideoFormValues>({
    resolver: zodResolver(MomentsVideoFormSchema),
    defaultValues: EMPTY,
    values,
  });
  const isNew = !values;

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSave)} className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 items-start gap-x-3 gap-y-3.5">
          <TextField name="brideName" />
          <TextField name="groomName" />
          <TextField name="weddingDate" />
          <FormField
            control={form.control}
            name="style"
            render={({ field }) => (
              <FormItem>
                <FormLabel>סגנון</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full data-[size=default]:h-11">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {MOMENTS_STYLES.map((style) => (
                      <SelectItem key={style.id} value={style.id}>
                        {style.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <TextField name="phone" className="col-span-2" />
        </div>
        {isNew || form.formState.isDirty ? (
          <Button type="submit" disabled={pending} variant={isNew ? 'default' : 'outline'} className="h-11">
            {isNew ? 'יצירת הקישור' : 'שמירת הפרטים'}
          </Button>
        ) : null}
      </form>
    </Form>
  );
}
