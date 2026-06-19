import { NextResponse } from 'next/server';
import axios from 'axios';
import { checkRateLimit, getClientKey } from '@/lib/rate-limit';

const PLAYLIST_ID_PATTERN = /^[a-zA-Z0-9_-]{10,80}$/;

export async function GET(request: Request) {
  const rateLimit = checkRateLimit(`playlist:${getClientKey(request)}`);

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
  const playlistId = searchParams.get('playlistId');
  const pageToken = searchParams.get('pageToken');

  if (!playlistId || !PLAYLIST_ID_PATTERN.test(playlistId)) {
    return NextResponse.json({ error: 'Invalid playlist ID parameter' }, { status: 400 });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: 'Playlist API is not configured' }, { status: 503 });
  }

  try {
    const response = await axios.get('https://www.googleapis.com/youtube/v3/playlistItems', {
      params: {
        part: 'snippet,contentDetails',
        playlistId,
        maxResults: 50,
        pageToken: pageToken || undefined,
        key: apiKey,
      },
    });

    return NextResponse.json(response.data);
  } catch (error) {
    console.error('YouTube API Playlist Error:', error);
    return NextResponse.json({ error: 'Failed to fetch playlist items' }, { status: 500 });
  }
}
