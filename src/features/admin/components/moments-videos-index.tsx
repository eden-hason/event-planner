import Link from 'next/link';
import { Clapperboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getMomentsStyle } from '@/features/moments/utils/styles';
import { formatWeddingDate } from '@/features/moments/utils/wedding-date';
import { cn } from '@/lib/utils';
import type { MomentsVideoRow } from '../types';
import { countLabel } from '../utils/labels';
import { momentsDownloadsLabel, momentsVideoState } from '../utils/moments-videos';
import { Surface } from './band';
import { LinkedTableRow } from './linked-table-row';
import { MomentsStateBadge } from './moments-state-badge';

const HEAD = 'h-10 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase';

/** Every Save the Date Video that was ordered. A row opens its sheet, on `?video=` */
export function MomentsVideosIndex({
  videos,
  openVideoId,
}: {
  videos: MomentsVideoRow[];
  openVideoId: string | null;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-semibold tracking-tight">סרטוני Moments</h1>
          <p className="text-muted-foreground text-[13px]">
            {countLabel(videos.length, 'סרטון אחד', 'סרטונים')}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/moments?video=new" scroll={false}>
            סרטון חדש
          </Link>
        </Button>
      </div>

      {videos.length === 0 ? (
        <Empty className="bg-card min-h-80 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Clapperboard />
            </EmptyMedia>
            <EmptyTitle>עדיין אין סרטונים</EmptyTitle>
            <EmptyDescription>
              אחרי שזוג משלם, יוצרים כאן סרטון ושולחים לו את הקישור
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Surface>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/35 hover:bg-muted/35">
                <TableHead className={cn(HEAD, 'ps-4')}>זוג</TableHead>
                <TableHead className={cn(HEAD, 'max-sm:hidden')}>סגנון</TableHead>
                <TableHead className={HEAD}>מצב</TableHead>
                <TableHead className={cn(HEAD, 'pe-4')}>הורדות</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {videos.map((video) => {
                const href = `/admin/moments?video=${video.id}`;
                const style = getMomentsStyle(video.style).name;
                return (
                  <LinkedTableRow
                    key={video.id}
                    href={href}
                    className={cn('group', video.id === openVideoId && 'bg-primary-tint')}
                  >
                    {/* Names wrap, so the whole row fits a phone without scrolling sideways */}
                    <TableCell className="py-3 ps-4 whitespace-normal">
                      <Link href={href} scroll={false} className="font-medium group-hover:underline">
                        <bdi dir="ltr">
                          {video.brideName} &amp; {video.groomName}
                        </bdi>
                      </Link>
                      <div className="text-muted-foreground mt-0.5 text-[12px] tabular-nums">
                        {formatWeddingDate(video.weddingDate)}
                        <span className="sm:hidden"> · {style}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3 text-[13px] max-sm:hidden">{style}</TableCell>
                    <TableCell className="py-3">
                      <MomentsStateBadge state={momentsVideoState(video)} />
                    </TableCell>
                    <TableCell
                      className={cn(
                        'py-3 pe-4 text-[13px] whitespace-normal',
                        !video.publishedAt && 'text-muted-foreground',
                      )}
                    >
                      {momentsDownloadsLabel(video)}
                    </TableCell>
                  </LinkedTableRow>
                );
              })}
            </TableBody>
          </Table>
        </Surface>
      )}
    </div>
  );
}
