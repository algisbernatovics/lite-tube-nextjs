import { describe, expect, it, vi } from 'vitest';
import { YouTubeError, createYouTubeService } from './service';

const VIDEO_ID = 'dQw4w9WgXcQ';

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function searchPayload() {
  return {
    items: [
      {
        id: { videoId: VIDEO_ID },
        snippet: {
          title: 'Top Hits',
          channelTitle: 'Revive Music',
          thumbnails: { high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' } },
        },
      },
    ],
  };
}

function scrapeHtml() {
  const data = {
    contents: {
      videoRenderer: {
        videoId: VIDEO_ID,
        title: { simpleText: 'Scraped video' },
        ownerText: { simpleText: 'Scraped channel' },
        lengthText: { simpleText: '1:02' },
        thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' }] },
      },
    },
  };

  return `<html><script>var ytInitialData = ${JSON.stringify(data)};</script></html>`;
}

describe('createYouTubeService search', () => {
  it('uses the Data API when a key is configured and enriches durations', async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = input.toString();
      if (url.includes('/search?')) {
        return jsonResponse(searchPayload());
      }
      return jsonResponse({
        items: [{ id: VIDEO_ID, contentDetails: { duration: 'PT2H29M42S' } }],
      });
    });

    const service = createYouTubeService({ apiKey: 'test-key', fetchImpl });
    const results = await service.searchVideos('  trending   music ');

    expect(results).toEqual([
      {
        id: VIDEO_ID,
        title: 'Top Hits',
        channelTitle: 'Revive Music',
        thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
        durationSeconds: 8982,
      },
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[0]?.[0].toString()).toContain('q=trending+music');
    expect(fetchImpl.mock.calls[0]?.[0].toString()).toContain('key=test-key');
  });

  it('falls back to the search page when the API fails', async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      if (input.toString().includes('googleapis.com')) {
        throw new Error('network down');
      }
      return new Response(scrapeHtml(), { status: 200 });
    });

    const service = createYouTubeService({ apiKey: 'bad-key', fetchImpl });
    const results = await service.searchVideos('lofi');

    expect(results[0]).toMatchObject({ title: 'Scraped video', durationSeconds: 62 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('scrapes search results when no API key is configured', async () => {
    const fetchImpl = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(async () => new Response(scrapeHtml(), { status: 200 }));
    const service = createYouTubeService({ fetchImpl });

    await expect(service.searchVideos('lofi')).resolves.toHaveLength(1);
    expect(fetchImpl.mock.calls[0]?.[0].toString()).toContain('youtube.com/results');
  });

  it('rejects invalid queries and wraps network errors', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('offline');
    });
    const service = createYouTubeService({ fetchImpl });

    await expect(service.searchVideos('   ')).rejects.toMatchObject({ code: 'invalid_input' });
    await expect(service.searchVideos('lofi')).rejects.toBeInstanceOf(YouTubeError);
  });
});

describe('createYouTubeService video details', () => {
  it('returns full details from the Data API', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        items: [
          {
            id: VIDEO_ID,
            snippet: {
              title: 'Top Hits',
              channelTitle: 'Revive Music',
              description: 'A mix.',
              thumbnails: { high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' } },
            },
            contentDetails: { duration: 'PT2H' },
            statistics: { viewCount: '1000' },
          },
        ],
      })
    );
    const service = createYouTubeService({ apiKey: 'test-key', fetchImpl });

    await expect(service.getVideo(VIDEO_ID)).resolves.toMatchObject({
      title: 'Top Hits',
      durationSeconds: 7200,
      viewCount: 1000,
    });
  });

  it('throws not_found when the API has no item for the video', async () => {
    const fetchImpl = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(async () => jsonResponse({ items: [] }));
    const service = createYouTubeService({ apiKey: 'test-key', fetchImpl });

    await expect(service.getVideo(VIDEO_ID)).rejects.toMatchObject({ code: 'not_found' });
  });

  it('falls back to oEmbed when no API key is configured', async () => {
    const fetchImpl = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(async () =>
      jsonResponse({
        title: 'Fallback title',
        author_name: 'Fallback channel',
        thumbnail_url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      })
    );
    const service = createYouTubeService({ fetchImpl });

    await expect(service.getVideo(VIDEO_ID)).resolves.toMatchObject({
      title: 'Fallback title',
      channelTitle: 'Fallback channel',
      durationSeconds: null,
    });
    expect(fetchImpl.mock.calls[0]?.[0].toString()).toContain('youtube.com/oembed');
  });

  it('maps an oEmbed 404 to not_found', async () => {
    const fetchImpl = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(async () => new Response('', { status: 404 }));
    const service = createYouTubeService({ fetchImpl });

    await expect(service.getVideo(VIDEO_ID)).rejects.toMatchObject({ code: 'not_found' });
  });

  it('rejects malformed video IDs before fetching', async () => {
    const fetchImpl = vi.fn();
    const service = createYouTubeService({ fetchImpl });

    await expect(service.getVideo('bad')).rejects.toMatchObject({ code: 'invalid_input' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
