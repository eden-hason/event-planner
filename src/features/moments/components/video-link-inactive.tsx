import { IconBrandWhatsapp } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { videoWhatsAppUrl } from '../utils/video-messages';
import { VideoPageHeader } from './video-page-header';

/** A link that is wrong or turned off. It does not say which, and names nobody */
export function VideoLinkInactive() {
  return (
    <div className="flex min-h-dvh flex-col">
      <VideoPageHeader className="lg:px-16 lg:py-8" />
      <main className="flex flex-1 flex-col items-center justify-center gap-7 px-6 pb-24 text-center">
        <h1 className="text-[34px] leading-tight font-light">הקישור לא פעיל</h1>
        <Button asChild className="h-14 gap-2.5 rounded-full px-8 text-lg font-medium">
          <a href={videoWhatsAppUrl('inactive')} target="_blank" rel="noopener">
            <IconBrandWhatsapp aria-hidden className="size-[22px]" stroke={1.8} />
            כתבו לנו בוואטסאפ
          </a>
        </Button>
      </main>
    </div>
  );
}
