'use client';

import { Analytics } from '@vercel/analytics/react';
import { redactMomentsVideoCode } from '@/features/moments/utils/video-path';

/** Vercel's page views, without the private codes of the Moments delivery pages */
export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => ({ ...event, url: redactMomentsVideoCode(event.url) })}
    />
  );
}
