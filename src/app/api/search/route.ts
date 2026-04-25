import { NextResponse } from 'next/server';
import axios from 'axios';
import { searchVideos } from '@/lib/youtube';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');

  if (!q) {
    return NextResponse.json({ error: 'Missing query parameter' }, { status: 400 });
  }

  try {
    const response = await searchVideos(q);

    return NextResponse.json(response.data);
  } catch (error) {
    console.error('YouTube API Search Error:', error);

    if (axios.isAxiosError(error)) {
      const rawResponse =
        typeof error.response?.data === 'string'
          ? error.response.data
          : JSON.stringify(error.response?.data ?? null, null, 2);

      return NextResponse.json(
        {
          error: 'Failed to fetch search results',
          debug: {
            message: error.message,
            upstreamStatus: error.response?.status ?? null,
            rawResponse,
          },
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch search results',
        debug: {
          rawResponse: String(error),
        },
      },
      { status: 500 }
    );
  }
}
