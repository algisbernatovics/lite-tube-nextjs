import { NextResponse } from 'next/server';
import { getVideoDetails } from '@/lib/youtube';
import { checkRateLimit } from '@/lib/rate-limit';
import { isYouTubeVideoId } from '@/lib/youtube-input';

const VIDEO_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!isYouTubeVideoId(id)) {
    return NextResponse.json({ error: 'Invalid video ID parameter' }, { status: 400 });
  }

  const rateLimit = checkRateLimit(request, 'video-info', 120);

  if (rateLimit.limited) {
    return NextResponse.json(
      { error: 'Too many video requests. Please try again shortly.' },
      { status: 429, headers: rateLimit.headers }
    );
  }

  try {
    const response = await getVideoDetails(id);

    if (!response.data.items || response.data.items.length === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    return NextResponse.json(response.data.items[0], {
      headers: {
        ...rateLimit.headers,
        ...VIDEO_CACHE_HEADERS,
      },
    });
  } catch (error) {
    console.error('YouTube API Video Error:', error);
    return NextResponse.json(
      { error: 'Video details are temporarily unavailable.' },
      { status: 502, headers: rateLimit.headers }
    );
  }
}
