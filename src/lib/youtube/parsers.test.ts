import { describe, expect, it } from 'vitest';
import {
  extractInitialData,
  parseApiDurations,
  parseApiSearchResponse,
  parseApiVideoResponse,
  parseOEmbedVideo,
  parseSearchPage,
} from './parsers';

const VIDEO_ID = 'dQw4w9WgXcQ';

function searchPage(data: unknown) {
  return `<html><body><script>var ytInitialData = ${JSON.stringify(data)};</script></body></html>`;
}

describe('extractInitialData', () => {
  it('extracts parsed JSON from a YouTube page', () => {
    expect(extractInitialData(searchPage({ contents: { ok: true } }))).toEqual({
      contents: { ok: true },
    });
  });

  it('handles escaped braces inside strings', () => {
    const data = { title: 'brace } and { inside', items: [1] };
    expect(extractInitialData(searchPage(data))).toEqual(data);
  });

  it('returns null when the initial data is missing or malformed', () => {
    expect(extractInitialData('<html></html>')).toBeNull();
    expect(extractInitialData('<script>var ytInitialData = {broken;</script>')).toBeNull();
  });
});

describe('parseSearchPage', () => {
  it('maps video renderers into search results', () => {
    const html = searchPage({
      contents: {
        videoRenderer: {
          videoId: VIDEO_ID,
          title: { runs: [{ text: 'Rainy Night ' }, { text: 'Focus' }] },
          ownerText: { runs: [{ text: 'JsVibes Music' }] },
          lengthText: { simpleText: '3:15:00' },
          thumbnail: {
            thumbnails: [
              { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/default.jpg' },
              { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' },
            ],
          },
        },
      },
    });

    expect(parseSearchPage(html)).toEqual([
      {
        id: VIDEO_ID,
        title: 'Rainy Night Focus',
        channelTitle: 'JsVibes Music',
        thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
        durationSeconds: 11700,
      },
    ]);
  });

  it('deduplicates video IDs and ignores invalid renderers', () => {
    const renderer = {
      videoId: VIDEO_ID,
      title: { simpleText: 'Talk' },
      ownerText: { simpleText: 'Channel' },
      thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/a/hqdefault.jpg' }] },
    };
    const html = searchPage({
      contents: [
        { videoRenderer: renderer },
        { videoRenderer: renderer },
        { videoRenderer: { videoId: 'bad', title: { simpleText: 'Bad' } } },
      ],
    });

    expect(parseSearchPage(html)).toHaveLength(1);
  });

  it('falls back to the YouTube thumbnail host for untrusted thumbnail URLs', () => {
    const html = searchPage({
      videoRenderer: {
        videoId: VIDEO_ID,
        title: { simpleText: 'Video' },
        ownerText: { simpleText: 'Channel' },
        thumbnail: { thumbnails: [{ url: 'https://example.com/thumb.jpg' }] },
      },
    });

    expect(parseSearchPage(html)[0]?.thumbnailUrl).toBe(
      `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`
    );
  });

  it('returns an empty list for pages without initial data', () => {
    expect(parseSearchPage('<html></html>')).toEqual([]);
  });
});

describe('parseApiSearchResponse', () => {
  it('maps YouTube Data API search items', () => {
    const payload = {
      items: [
        {
          id: { videoId: VIDEO_ID },
          snippet: {
            title: 'A video',
            channelTitle: 'A channel',
            thumbnails: {
              medium: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg' },
              high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' },
            },
          },
        },
        { id: { channelId: 'not-a-video' }, snippet: {} },
      ],
    };

    expect(parseApiSearchResponse(payload)).toEqual([
      {
        id: VIDEO_ID,
        title: 'A video',
        channelTitle: 'A channel',
        thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
        durationSeconds: null,
      },
    ]);
  });

  it('returns an empty list for malformed payloads', () => {
    expect(parseApiSearchResponse(null)).toEqual([]);
    expect(parseApiSearchResponse({ items: 'nope' })).toEqual([]);
  });
});

describe('parseApiVideoResponse', () => {
  it('maps full video details', () => {
    const payload = {
      items: [
        {
          id: VIDEO_ID,
          snippet: {
            title: 'Top Hits',
            channelTitle: 'Revive Music',
            description: 'Drive-time mix.',
            publishedAt: '2026-01-02T03:04:05Z',
            thumbnails: { high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' } },
          },
          contentDetails: { duration: 'PT2H29M42S' },
          statistics: { viewCount: '69600000' },
        },
      ],
    };

    expect(parseApiVideoResponse(payload)).toEqual({
      id: VIDEO_ID,
      title: 'Top Hits',
      channelTitle: 'Revive Music',
      thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      description: 'Drive-time mix.',
      durationSeconds: 8982,
      viewCount: 69_600_000,
      publishedAt: '2026-01-02T03:04:05Z',
    });
  });

  it('falls back to the standard thumbnail and null statistics', () => {
    const payload = {
      items: [
        {
          id: VIDEO_ID,
          snippet: { title: 'T', channelTitle: 'C', description: '' },
          statistics: {},
        },
      ],
    };

    expect(parseApiVideoResponse(payload)).toMatchObject({
      thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
      durationSeconds: null,
      viewCount: null,
      publishedAt: null,
    });
  });

  it('returns null when no video exists', () => {
    expect(parseApiVideoResponse({ items: [] })).toBeNull();
    expect(parseApiVideoResponse(undefined)).toBeNull();
  });
});

describe('parseApiDurations', () => {
  it('maps video IDs to duration seconds', () => {
    const payload = {
      items: [
        { id: VIDEO_ID, contentDetails: { duration: 'PT1H2M3S' } },
        { id: 'bad', contentDetails: {} },
      ],
    };

    const durations = parseApiDurations(payload);
    expect(durations.get(VIDEO_ID)).toBe(3723);
    expect(durations.size).toBe(1);
  });
});

describe('parseOEmbedVideo', () => {
  it('maps oEmbed data and leaves unknown fields null', () => {
    const payload = {
      title: 'A video',
      author_name: 'A channel',
      thumbnail_url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    };

    expect(parseOEmbedVideo(payload, VIDEO_ID)).toEqual({
      id: VIDEO_ID,
      title: 'A video',
      channelTitle: 'A channel',
      thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      description: '',
      durationSeconds: null,
      viewCount: null,
      publishedAt: null,
    });
  });

  it('returns null for malformed payloads', () => {
    expect(parseOEmbedVideo({ title: 123 }, VIDEO_ID)).toBeNull();
  });
});
