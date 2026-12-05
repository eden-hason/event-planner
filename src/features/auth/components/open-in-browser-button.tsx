'use client';

import { useTranslations } from 'next-intl';
import { systemBrowserUrl } from '@/lib/in-app-browser';
import { GoogleIcon } from '@/components/icons';
import { FlowPill } from '@/components/flow/flow-ui';

/**
 * Google sign-in from inside an app's own browser, where Google refuses an
 * embedded WebView: the Google button becomes a way out to the phone's real
 * browser, at this same page, where Google works. The hint underneath covers
 * an app that swallows the link, and a platform with no link to offer.
 */
export function OpenInBrowserButton({
  platform,
}: {
  platform: 'android' | 'ios' | 'other';
}) {
  const t = useTranslations('auth');

  // Built on tap rather than render: the page's own URL, query and all, is
  // only known in the browser.
  const openInBrowser = () => {
    const url = systemBrowserUrl(window.location.href, platform);
    if (url) window.location.href = url;
  };

  return (
    <>
      {platform !== 'other' && (
        <FlowPill variant="outline" onClick={openInBrowser}>
          <GoogleIcon />
          <span>{t('googleInBrowser')}</span>
        </FlowPill>
      )}
      <p className="text-center text-[13px] leading-relaxed text-pretty text-[var(--kt-ink-faint)]">
        {t('inAppGoogleHint')}
      </p>
    </>
  );
}
