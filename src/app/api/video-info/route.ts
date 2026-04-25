import { NextResponse } from 'next/server';
import { getVideoDetails } from '@/lib/youtube';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Missing video ID parameter' }, { status: 400 });
  }

  try {
    const response = await getVideoDetails(id);

    if (!response.data.items || response.data.items.length === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    return NextResponse.json(response.data.items[0]);
  } catch (error) {
    console.error('YouTube API Video Error:', error);
    return NextResponse.json({ error: 'Failed to fetch video details' }, { status: 500 });
  }
}
