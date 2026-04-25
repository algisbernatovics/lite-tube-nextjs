import { NextResponse } from 'next/server';
import ytdl from '@distube/ytdl-core';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return new NextResponse('Missing ID', { status: 400 });
  }

  try {
    const videoUrl = `https://www.youtube.com/watch?v=${id}`;

    // ytdl-core streams video+audio natively muxed by YouTube 
    // Format 22 (720p) or 18 (360p) generally support muxed outputs 
    const ytStream = ytdl(videoUrl, {
      quality: 'highest',
      filter: 'audioandvideo',
    });

    const readable = new ReadableStream({
      start(controller) {
        ytStream.on('data', (chunk) => {
           try { controller.enqueue(chunk); } catch {}
        });
        ytStream.on('end', () => {
           try { controller.close() } catch {}
        });
        ytStream.on('error', (err) => {
          console.error('ytdl-core stream error:', err);
          try { controller.error(err) } catch {}
        });
      },
      cancel() {
        ytStream.destroy();
      }
    });

    const headers = new Headers();
    headers.set('Content-Type', 'video/mp4');
    headers.set('Cache-Control', 'no-cache');
    headers.set('Access-Control-Allow-Origin', '*');

    return new NextResponse(readable, { status: 200, headers });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Streaming error:', message);
    return new NextResponse(`Internal server error: ${message}`, { status: 500 });
  }
}
