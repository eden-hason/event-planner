import { IconBrandWhatsapp } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { videoWhatsAppUrl } from '../utils/video-messages';
import { MomentsBrand } from './moments-brand';

/** Kululu's WhatsApp and the Moments mark, which swap sides on a wide screen */
export function VideoPageHeader({ names, className }: { names?: string; className?: string }) {
  return (
    <header
      className={cn(
        'flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+14px)] pb-3.5 lg:flex-row-reverse lg:p-0',
        className,
      )}
    >
      <a
        href={videoWhatsAppUrl('question', names)}
        target="_blank"
        rel="noopener"
        className="flex h-11 items-center justify-center rounded-full text-base text-white max-lg:w-11 max-lg:bg-(--palette-plum-950)/65"
      >
        <IconBrandWhatsapp aria-hidden className="size-[22px] lg:hidden" stroke={1.8} />
        <span className="max-lg:sr-only">דברו איתנו</span>
      </a>
      {/* The mark is dark lettering on white, whatever is behind it */}
      <div className="theme-locked-light">
        <MomentsBrand inHeader />
      </div>
    </header>
  );
}
