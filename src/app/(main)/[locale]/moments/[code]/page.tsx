import type { Metadata, Viewport } from 'next';
import { setRequestLocale } from 'next-intl/server';
import beachPoster from '@/assets/moments/beach-poster.jpg';
import { VideoPage } from '@/features/moments';
import { getMomentsVideoPage } from '@/features/moments/queries/video';
import { redirect } from '@/i18n/navigation';

// Read on every request: the page changes the moment the video is published.
export const dynamic = 'force-dynamic';

export const viewport: Viewport = { themeColor: '#0c0711' };

type Props = { params: Promise<{ locale: string; code: string }> };

/** The WhatsApp preview: the couple's names over a general picture, in both states */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const video = await getMomentsVideoPage(code);
  const title = video ? `הסרטון של ${video.brideName} & ${video.groomName}` : 'Kululu Moments';
  const description = 'סרטון Save the Date מבית Kululu Moments';

  return {
    title,
    description,
    robots: { index: false, follow: false },
    // The address is the key to the video, so it is not passed on to other sites
    referrer: 'no-referrer',
    openGraph: {
      title,
      description,
      siteName: 'Kululu Moments',
      locale: 'he_IL',
      type: 'website',
      images: [{ url: beachPoster.src, width: beachPoster.width, height: beachPoster.height }],
    },
    twitter: { card: 'summary', title, description, images: [beachPoster.src] },
  };
}

/** A couple's Save the Date Video. Hebrew only, like the page it was bought on */
export default async function MomentsVideoRoute({ params }: Props) {
  const { locale, code } = await params;
  if (locale !== 'he') redirect({ href: `/moments/${code}`, locale: 'he' });

  setRequestLocale(locale);
  return <VideoPage video={await getMomentsVideoPage(code)} />;
}
