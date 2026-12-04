import { headers } from 'next/headers';
import { redirect } from '@/i18n/navigation';
import { setRequestLocale } from 'next-intl/server';
import { detectInAppBrowser } from '@/lib/in-app-browser';
import { SignInScreen } from '@/features/auth/components/sign-in-screen';
import { hasDestination, safeReturnPath } from '@/features/auth';
import { getCurrentUser, getUserProfile } from '@/features/auth/queries';
import { getLastSignInMethod } from '@/features/auth/services/last-method';
import { getAllUserEvents, getDraftEvent } from '@/features/events/queries';
import { formatPhone } from '@/lib/phone';

/**
 * TEMPORARY. Records what a signed-out tap on an Owner Message's `/app` link
 * looks like, to learn how WhatsApp's in-app browser identifies itself before
 * building a "open in your browser" prompt for it. The headers besides the
 * user agent are the other places a WebView can give itself away: Chromium's
 * client hints name an "Android WebView" brand, and some WebViews still send
 * X-Requested-With with the host app's package name. Remove once the strings
 * are captured.
 */
async function logInAppBrowserProbe(next: string | undefined) {
  if (!next?.replace(/^\/en(?=\/|$)/, '').startsWith('/app')) return;
  const h = await headers();
  console.info('[login-ua]', {
    next,
    userAgent: h.get('user-agent'),
    secChUa: h.get('sec-ch-ua'),
    secChUaMobile: h.get('sec-ch-ua-mobile'),
    secChUaPlatform: h.get('sec-ch-ua-platform'),
    xRequestedWith: h.get('x-requested-with'),
    referer: h.get('referer'),
  });
}

// Force dynamic rendering since this page uses cookies for authentication
export const dynamic = 'force-dynamic';

/**
 * The front door (ADR 0059), and the end of every sign-in for a new account:
 *
 *   - no session, or a Visitor's: the choice of how to sign in
 *   - an account with no profile yet: the profile step (ADR 0060), whichever
 *     way it arrived - phone, Google, a Co-planner Link - then on to `next`
 *   - an account with a profile: nothing to do here, on to `next`
 */
export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; method?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // `method=phone` is the profile step's switch to the other Sign-in Method,
  // which has already chosen the phone (backlog 0029).
  const { next: rawNext, method } = await searchParams;
  const next = rawNext ? safeReturnPath(rawNext) : undefined;
  const user = await getCurrentUser();

  if (user && !user.isVisitor) {
    const profile = await getUserProfile();
    if (profile?.initialSetupComplete) {
      redirect({ href: next || '/app', locale });
    }

    // A brand-new account with nothing yet and nowhere particular to go may be
    // an Owner who opened their Event with the other method (backlog 0029). A
    // co-planner arrives with somewhere to go, or with an Event already.
    let usedMethod: typeof user.signInMethod = undefined;
    if (!hasDestination(next) && user.signInMethod) {
      const [events, draft] = await Promise.all([getAllUserEvents(), getDraftEvent()]);
      if (events.length === 0 && !draft) usedMethod = user.signInMethod;
    }

    return (
      <SignInScreen
        next={next}
        offerTryWithout={false}
        startAt="profile"
        profile={{
          fullName: profile?.fullName ?? '',
          phone: profile?.phoneNumber
            ? formatPhone(profile.phoneNumber)
            : user.phone
              ? formatPhone(`+${user.phone.replace(/^\+/, '')}`)
              : '',
        }}
        usedMethod={usedMethod}
      />
    );
  }

  await logInAppBrowserProbe(next);

  const h = await headers();
  const inAppBrowser = detectInAppBrowser(h.get('user-agent'), h.get('sec-ch-ua'));
  const lastMethod = await getLastSignInMethod();

  // Signing in from here replaces a Visitor's session, and their Event goes
  // with it once the sign-in succeeds - so they are told before they start.
  // A Visitor with nothing yet loses nothing, and needs no warning.
  let holdsUnsavedEvent = false;
  if (user?.isVisitor) {
    const [events, draft] = await Promise.all([getAllUserEvents(), getDraftEvent()]);
    holdsUnsavedEvent = events.length > 0 || !!draft;
  }

  return (
    <SignInScreen
      next={next}
      // On the way to somewhere a Visitor cannot go - a Co-planner Link, an
      // Event's page - trying without an account would be a dead end, and a
      // Visitor already is trying (ADR 0059).
      offerTryWithout={!hasDestination(next) && !user}
      holdsUnsavedEvent={holdsUnsavedEvent}
      inAppBrowser={inAppBrowser}
      lastMethod={lastMethod}
      startAt={method === 'phone' ? 'phone' : 'choose'}
    />
  );
}
