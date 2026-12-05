'use client';

import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import type { PackageCounts } from '../types';

/**
 * The package's headline number: records left, or how far over - in warning colour only
 * when over. Shared by the package sheet and the package page so they never disagree.
 */
export function PackageHeroCount({
  view,
  numberClassName,
}: {
  view: PackageCounts;
  /** The number's size, which differs between the sheet and the page. */
  numberClassName: string;
}) {
  const t = useTranslations('billing.packageSheet');
  const locale = useLocale();
  const over = view.state === 'over';
  const count = over ? view.over : view.left;

  return (
    <div
      className={cn(
        'flex items-baseline gap-2',
        over ? 'text-warning-strong' : 'text-foreground',
      )}
    >
      <span
        className={cn(
          'leading-none font-extrabold tabular-nums',
          numberClassName,
        )}
      >
        {count.toLocaleString(locale)}
      </span>
      <span className="text-base font-bold">
        {over ? t('heroOver', { count }) : t('heroLeft', { count })}
      </span>
    </div>
  );
}

/**
 * The quiet line under a package count when some Guest Records have no phone (ADR 0033), or
 * a number a call proved dead or someone else's (ADR 0061): they are in the list but not in
 * the count, so the count reads lower than the list. Nothing when every record counts.
 */
export function PackageUncountedNote({
  view,
  className,
}: {
  view: Pick<PackageCounts, 'uncounted' | 'badNumbers'>;
  className?: string;
}) {
  const t = useTranslations('billing.packageSheet');
  const lines = [
    view.uncounted > 0 && t('uncounted', { count: view.uncounted }),
    view.badNumbers > 0 && t('badNumbers', { count: view.badNumbers }),
  ].filter(Boolean);
  if (lines.length === 0) return null;

  return (
    <span className={cn('text-muted-foreground text-[12.5px] tabular-nums', className)}>
      {lines.join(' · ')}
    </span>
  );
}
