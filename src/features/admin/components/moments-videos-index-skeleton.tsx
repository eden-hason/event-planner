import { Skeleton } from '@/components/ui/skeleton';
import { Surface } from './band';

export function MomentsVideosIndexSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-9 w-24" />
      </div>
      <Surface>
        <div className="bg-muted/35 h-10 border-b" />
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex h-[61px] items-center gap-6 border-b px-4 last:border-b-0">
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </Surface>
    </div>
  );
}
