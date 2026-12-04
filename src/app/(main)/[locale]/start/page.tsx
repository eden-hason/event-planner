import { setRequestLocale } from 'next-intl/server';
import { redirect } from '@/i18n/navigation';
import { getCurrentUser } from '@/features/auth/queries';

export const dynamic = 'force-dynamic';

/**
 * The retired front door. The way in is now the sign-in screen (ADR 0059) and
 * events are created from the Events Page (ADR 0060); old links and bookmarks
 * land on whichever of the two fits.
 */
export default async function StartPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  redirect({ href: user ? '/app' : '/login', locale });
}
