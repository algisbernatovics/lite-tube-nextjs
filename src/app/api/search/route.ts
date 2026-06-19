import { NextResponse } from 'next/server';
import axios from 'axios';
import { checkRateLimit, getClientKey } from '@/lib/rate-limit';
import { normalizeSearchQuery } from '@/lib/validation';
import { searchVideos } from '@/lib/youtube';

export async function GET(request: Request) {
  const rateLimit = checkRateLimit(`search:${getClientKey(request)}`);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      {
        status: 429,
        headers: rateLimit.retryAfterSeconds
          ? { 'Retry-After': String(rateLimit.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = normalizeSearchQuery(searchParams.get('q'));

  if (!q) {
    return NextResponse.json({ error: 'Missing or invalid query parameter' }, { status: 400 });
  }

  try {
    const response = await searchVideos(q);

    return NextResponse.json(response.data);
  } catch (error) {
    console.error('YouTube API Search Error:', error);

    const isProduction = process.env.NODE_ENV === 'production';

    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        {
          error: 'Failed to fetch search results',
          ...(isProduction
            ? {}
            : {
                debug: {
                  message: error.message,
                  upstreamStatus: error.response?.status ?? null,
                },
              }),
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch search results',
      },
      { status: 500 }
    );
  }
}
