import { Suspense } from 'react';
import { TriangleAlert } from '@/components/icons';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  MomentsVideoSheet,
  MomentsVideoSheetError,
  MomentsVideoSheetSkeleton,
  MomentsVideosIndex,
  MomentsVideosIndexSkeleton,
  NewMomentsVideoSheet,
  RetryButton,
  UrlSheet,
} from '@/features/admin';
import { getMomentsVideoDetail, getMomentsVideos } from '@/features/admin/queries/moments-videos';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * The list and, on `?video=`, one video's sheet over it (`new` for one that does
 * not exist yet). Each has its own Suspense boundary and neither is awaited
 * here, so a row opens its sheet at once - see /admin/users/page.tsx.
 */
export default async function MomentsVideosPage({ searchParams }: { searchParams: SearchParams }) {
  const { video } = await searchParams;
  const openVideoId = typeof video === 'string' ? video : null;

  return (
    <>
      <Suspense fallback={<MomentsVideosIndexSkeleton />}>
        <VideosList openVideoId={openVideoId} />
      </Suspense>

      {openVideoId && (
        <UrlSheet param="video" className="sm:max-w-[452px]">
          {openVideoId === 'new' ? (
            <NewMomentsVideoSheet />
          ) : (
            <Suspense key={openVideoId} fallback={<MomentsVideoSheetSkeleton />}>
              <VideoSheetContents id={openVideoId} />
            </Suspense>
          )}
        </UrlSheet>
      )}
    </>
  );
}

async function VideosList({ openVideoId }: { openVideoId: string | null }) {
  const videos = await getMomentsVideos().catch((error: unknown) => {
    console.error('Moments videos failed:', error);
    return null;
  });
  if (videos) return <MomentsVideosIndex videos={videos} openVideoId={openVideoId} />;

  return (
    <Empty className="bg-card min-h-80 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TriangleAlert />
        </EmptyMedia>
        <EmptyTitle>הסרטונים לא נטענו</EmptyTitle>
        <EmptyDescription>
          משהו השתבש בטעינת הרשימה, כך שאין מה להציג. זה לא אומר שאין סרטונים
        </EmptyDescription>
      </EmptyHeader>
      <RetryButton />
    </Empty>
  );
}

async function VideoSheetContents({ id }: { id: string }) {
  const video = await getMomentsVideoDetail(id).catch((error: unknown) => {
    console.error('Moments video failed:', error);
    return undefined;
  });
  if (!video) return <MomentsVideoSheetError isMissing={video === null} />;
  return <MomentsVideoSheet video={video} />;
}
