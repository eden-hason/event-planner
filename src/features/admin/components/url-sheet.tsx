'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

/**
 * A sheet that is open while `param` is in the address; closing it takes the
 * param out. Deliberately separate from its contents: those are streamed in by a
 * Suspense boundary underneath (see /admin/users/page.tsx), and Radix would
 * replay the slide-in animation if the whole Sheet remounted when the fallback
 * swapped for the real thing. Keeping the shell mounted means clicking a row
 * opens the sheet immediately, and only the body waits on its query.
 */
export function UrlSheet({
  param,
  className,
  children,
}: {
  param: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function close() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(param);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <Sheet open onOpenChange={(open) => !open && close()}>
      <SheetContent className={cn('flex w-full flex-col gap-0 p-0', className)}>
        {children}
      </SheetContent>
    </Sheet>
  );
}
