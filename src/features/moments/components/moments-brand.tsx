import Image from 'next/image';
import boldLogo from '@/assets/moments/kululu-logo-bold.png';
import { cn } from '@/lib/utils';

/** The Kululu Moments mark, in a footer and, smaller, in a header */
export function MomentsBrand({ inHeader }: { inHeader?: boolean }) {
  return (
    <span
      dir="ltr"
      className={cn(
        'border-foreground/12 bg-card flex shrink-0 items-start gap-1.5 rounded-full border py-[7px] pr-4 pl-3',
        inHeader && 'max-[479px]:gap-1 max-[479px]:pr-3 max-[479px]:pl-2.5',
      )}
    >
      <Image
        src={boldLogo}
        alt="Kululu"
        priority={inHeader}
        className={cn('h-7 w-auto', inHeader && 'h-6 max-[479px]:h-5')}
      />
      <span
        className={cn(
          'font-rubik text-black',
          // leading-none comes last: cn() drops it when a font size follows
          inHeader
            ? 'mt-[3px] text-[18.5px] leading-none max-[479px]:text-[15.5px]'
            : 'mt-1 text-[21.5px] leading-none',
        )}
      >
        Moments
      </span>
    </span>
  );
}
