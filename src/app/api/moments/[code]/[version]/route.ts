import { NextResponse } from 'next/server';
import { MomentsVideoVersionSchema } from '@/features/moments/schemas/video';
import { createDownloadUrl, recordDownload } from '@/features/moments/services/video-files';
import { createServiceClient } from '@/lib/supabase/service';

type Context = { params: Promise<{ code: string; version: string }> };

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * A fresh download link for one version of a Save the Date Video. Asked for at
 * the tap rather than rendered into the page, which can stay open for longer
 * than a link lives. A route rather than a Server Action, so a page opened
 * before a deploy can still download.
 */
export async function GET(_request: Request, { params }: Context) {
  const { code, version } = await params;
  const parsed = MomentsVideoVersionSchema.safeParse(version);
  if (!parsed.success) return NextResponse.json(null, { status: 404, headers: NO_STORE });

  try {
    const url = await createDownloadUrl(createServiceClient(), code, parsed.data);
    return url
      ? NextResponse.json({ url }, { headers: NO_STORE })
      : NextResponse.json(null, { status: 404, headers: NO_STORE });
  } catch (error) {
    console.error('Moments download link failed:', error);
    return NextResponse.json(null, { status: 500, headers: NO_STORE });
  }
}

/** The couple has saved this version */
export async function POST(_request: Request, { params }: Context) {
  const { code, version } = await params;
  const parsed = MomentsVideoVersionSchema.safeParse(version);
  if (!parsed.success) return new NextResponse(null, { status: 404 });

  try {
    await recordDownload(createServiceClient(), code, parsed.data);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Moments download was not recorded:', error);
    return new NextResponse(null, { status: 500 });
  }
}
