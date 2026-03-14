import { NextResponse } from 'next/server';
import { spawn } from 'child_process';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return new NextResponse('Missing ID', { status: 400 });
  }

  try {
    const videoUrl = `https://www.youtube.com/watch?v=${id}`;

    // Get format info to set headers correctly
    // We request the best video+audio combined format, or fallback to something yt-dlp muxes on the fly
    // Note: Streaming muxed via stdout from yt-dlp directly is supported using `-o -`
    
    // Force standard MP4 combined formats (18 = 360p, 22 = 720p) which are guaranteed
    // to have both Audio and Video natively muxed by YouTube without needing FFmpeg.
    const ytDlpProcess = spawn('yt-dlp', [
      '-f', '22/18/best[ext=mp4]',
      '-o', '-',
      '--quiet',
      '--no-warnings',
      videoUrl
    ]);

    const readable = new ReadableStream({
      start(controller) {
        ytDlpProcess.stdout.on('data', (chunk) => {
           try { controller.enqueue(chunk); } catch(e){}
        });
        ytDlpProcess.stderr.on('data', (err) => console.error('yt-dlp stderr:', err.toString()));
        ytDlpProcess.on('close', () => {
           try { controller.close() } catch(e){}
        });
        ytDlpProcess.on('error', (err) => {
          console.error('yt-dlp stream error:', err);
          try { controller.error(err) } catch(e){}
        });
      },
      cancel() {
        ytDlpProcess.kill('SIGTERM');
      }
    });

    const headers = new Headers();
    headers.set('Content-Type', 'video/mp4');
    headers.set('Cache-Control', 'no-cache');
    headers.set('Access-Control-Allow-Origin', '*');

    return new NextResponse(readable, { status: 200, headers });
  } catch (error: any) {
    console.error('Streaming error:', error.message);
    return new NextResponse('Internal server error: ' + error.message, { status: 500 });
  }
}
