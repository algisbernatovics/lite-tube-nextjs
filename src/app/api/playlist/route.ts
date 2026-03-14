import { NextResponse } from 'next/server';
import axios from 'axios';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const playlistId = searchParams.get('playlistId');
  const pageToken = searchParams.get('pageToken');

  if (!playlistId) {
    return NextResponse.json({ error: 'Missing playlist ID parameter' }, { status: 400 });
  }

  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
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
