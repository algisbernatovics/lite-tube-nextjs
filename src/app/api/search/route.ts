import { NextResponse } from 'next/server';
import { searchVideos } from '@/lib/youtube';
import { checkRateLimit } from '@/lib/rate-limit';
import { normalizeSearchQuery } from '@/lib/youtube-input';

const SEARCH_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = normalizeSearchQuery(searchParams.get('q'));

  if (!q) {
    return NextResponse.json(
      { error: 'Search query must be between 1 and 100 characters.' },
      { status: 400 }
    );
  }

  const rateLimit = checkRateLimit(request, 'search', 60);

  if (rateLimit.limited) {
    return NextResponse.json(
      { error: 'Too many search requests. Please try again shortly.' },
      { status: 429, headers: rateLimit.headers }
    );
  }

  try {
    const response = await searchVideos(q);

    return NextResponse.json(response.data, {
      headers: {
        ...rateLimit.headers,
        ...SEARCH_CACHE_HEADERS,
      },
    });
  } catch (error) {
    console.error('YouTube API Search Error:', error);

    return NextResponse.json(
      { error: 'Search is temporarily unavailable. Please try again later.' },
      { status: 502, headers: rateLimit.headers }
    );
  }
}
