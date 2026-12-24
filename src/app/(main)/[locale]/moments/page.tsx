import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import beachPoster from '@/assets/moments/beach-poster.jpg';
import { MomentsPage } from '@/features/moments';
import { redirect } from '@/i18n/navigation';

const title = 'Kululu Moments - סרטון Save the Date לחתונה, מוכן באותו יום';
const description = 'סרטון מעוצב וטרנדי מותאם אישית עם השמות והתאריך שלכם';

// Set in full, so the root layout's preview of the planning app is not inherited.
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/moments' },
  openGraph: {
    title,
    description,
    url: '/moments',
    siteName: 'Kululu Moments',
    locale: 'he_IL',
    type: 'website',
    images: [{ url: beachPoster.src, width: beachPoster.width, height: beachPoster.height }],
  },
  twitter: { card: 'summary', title, description, images: [beachPoster.src] },
};

/** Kululu Moments. Hebrew only: the English locale is sent to the Hebrew page */
export default async function MomentsRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== 'he') redirect({ href: '/moments', locale: 'he' });

  setRequestLocale(locale);
  return <MomentsPage />;
}
