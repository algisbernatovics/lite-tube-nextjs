import { NextResponse } from 'next/server';
import { getVideo, YouTubeError } from '@/lib/youtube';

const VIDEO_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const video = await getVideo(id);

    return NextResponse.json(video, {
      headers: VIDEO_CACHE_HEADERS,
    });
  } catch (error) {
    if (error instanceof YouTubeError) {
      const status =
        error.code === 'invalid_input' ? 400 : error.code === 'not_found' ? 404 : 502;

      return NextResponse.json({ error: error.message }, { status });
    }

    console.error('Unexpected video API error:', error);

    return NextResponse.json(
      { error: 'Video details are temporarily unavailable.' },
      { status: 502 }
    );
  }
}
