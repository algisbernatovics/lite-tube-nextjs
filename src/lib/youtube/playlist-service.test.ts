import { describe, expect, it, vi } from 'vitest';
import { createYouTubeService } from './service';

const VIDEO_ID = 'dQw4w9WgXcQ';
const VIDEO_ID_TWO = '9bZkp7q19f0';
const PLAYLIST_ID = 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-';

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function playlistPage() {
  const data = {
    metadata: { playlistMetadataRenderer: { title: 'Kolekcija' } },
    sidebar: {
      playlistSidebarPrimaryInfoRenderer: {
        thumbnailRenderer: {
          playlistVideoThumbnailRenderer: {
            thumbnail: {
              thumbnails: [{ url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` }],
            },
          },
        },
        title: { runs: [{ text: 'Kolekcija' }] },
        stats: [{ runs: [{ text: '1' }, { text: ' video' }] }],
      },
      playlistSidebarSecondaryInfoRenderer: {
        videoOwner: { videoOwnerRenderer: { title: { runs: [{ text: 'LXST CXNTURY' }] } } },
      },
    },
    list: {
      playlistVideoListRenderer: {
        contents: [
          {
            playlistVideoRenderer: {
              videoId: VIDEO_ID,
              title: { runs: [{ text: 'First track' }] },
              shortBylineText: { runs: [{ text: 'LXST CXNTURY' }] },
              lengthText: { simpleText: '3:42' },
              thumbnail: {
                thumbnails: [{ url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` }],
              },
            },
          },
        ],
      },
    },
  };

  return `<html><script>var ytInitialData = ${JSON.stringify(data)};</script></html>`;
}

describe('createYouTubeService playlist data', () => {
  it('returns playlists and videos from the Data API and enriches counts and durations', async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = input.toString();
      if (url.includes('/search?')) {
        return jsonResponse({
          items: [
            {
              id: { kind: 'youtube#video', videoId: VIDEO_ID },
              snippet: {
                title: 'A video',
                channelTitle: 'A channel',
                thumbnails: { high: { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` } },
              },
            },
            {
              id: { kind: 'youtube#playlist', playlistId: PLAYLIST_ID },
              snippet: {
                title: 'A playlist',
                channelTitle: 'A channel',
                thumbnails: {
                  high: { url: `https://i.ytimg.com/vi/${VIDEO_ID_TWO}/hqdefault.jpg` },
                },
              },
            },
          ],
        });
      }
      if (url.includes('/videos?')) {
        return jsonResponse({
          items: [{ id: VIDEO_ID, contentDetails: { duration: 'PT2M48S' } }],
        });
      }
      if (url.includes('/playlists?')) {
        return jsonResponse({
          items: [{ id: PLAYLIST_ID, contentDetails: { itemCount: 12 } }],
        });
      }
      return jsonResponse({}, 404);
    });

    const service = createYouTubeService({ apiKey: 'test-key', fetchImpl });
    const catalog = await service.searchCatalog('lxst');

    expect(catalog.videos[0]).toMatchObject({ id: VIDEO_ID, durationSeconds: 168 });
    expect(catalog.playlists[0]).toMatchObject({
      id: PLAYLIST_ID,
      title: 'A playlist',
      videoCount: 12,
    });
    expect(fetchImpl.mock.calls[0]?.[0].toString()).toContain('type=video%2Cplaylist');
  });

  it('parses playlist results from the public search page without an API key', async () => {
    const html = `<html><script>var ytInitialData = ${JSON.stringify({
      contents: [
        {
          lockupViewModel: {
            contentId: PLAYLIST_ID,
            contentType: 'LOCKUP_CONTENT_TYPE_PLAYLIST',
            contentImage: {
              collectionThumbnailViewModel: {
                primaryThumbnail: {
                  thumbnailViewModel: {
                    image: {
                      sources: [
                        { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` },
                      ],
                    },
                  },
                },
              },
            },
            metadata: {
              lockupMetadataViewModel: {
                title: { content: 'Kolekcija' },
                metadata: {
                  contentMetadataViewModel: {
                    metadataRows: [
                      { metadataParts: [{ text: { content: 'LXST CXNTURY' } }] },
                    ],
                  },
                },
              },
            },
          },
        },
      ],
    })};</script></html>`;

    const fetchImpl = vi.fn(async () => new Response(html, { status: 200 }));
    const service = createYouTubeService({ fetchImpl });
    const catalog = await service.searchCatalog('lxst');

    expect(catalog.playlists[0]).toMatchObject({ id: PLAYLIST_ID, title: 'Kolekcija' });
    expect(catalog.videos).toEqual([]);
  });

  it('fetches a paginated playlist with durations from the Data API', async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = input.toString();
      if (url.includes('/playlists?')) {
        return jsonResponse({
          items: [
            {
              id: PLAYLIST_ID,
              snippet: {
                title: 'Kolekcija',
                channelTitle: 'LXST CXNTURY',
                thumbnails: { high: { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` } },
              },
              contentDetails: { itemCount: 2 },
            },
          ],
        });
      }
      if (url.includes('/playlistItems?')) {
        if (url.includes('pageToken=page-2')) {
          return jsonResponse({
            items: [
              {
                snippet: {
                  title: 'Second track',
                  videoOwnerChannelTitle: 'LXST CXNTURY',
                  thumbnails: {
                    medium: { url: `https://i.ytimg.com/vi/${VIDEO_ID_TWO}/hqdefault.jpg` },
                  },
                },
                contentDetails: { videoId: VIDEO_ID_TWO },
              },
            ],
          });
        }
        return jsonResponse({
          nextPageToken: 'page-2',
          items: [
            {
              snippet: {
                title: 'First track',
                videoOwnerChannelTitle: 'LXST CXNTURY',
                thumbnails: {
                  medium: { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` },
                },
              },
              contentDetails: { videoId: VIDEO_ID },
            },
          ],
        });
      }
      if (url.includes('/videos?')) {
        return jsonResponse({
          items: [
            { id: VIDEO_ID, contentDetails: { duration: 'PT3M42S' } },
            { id: VIDEO_ID_TWO, contentDetails: { duration: 'PT4M5S' } },
          ],
        });
      }
      return jsonResponse({}, 404);
    });

    const service = createYouTubeService({ apiKey: 'test-key', fetchImpl });
    const playlist = await service.getPlaylist(PLAYLIST_ID);

    expect(playlist.title).toBe('Kolekcija');
    expect(playlist.items.map((item) => [item.videoId, item.durationSeconds, item.position])).toEqual([
      [VIDEO_ID, 222, 1],
      [VIDEO_ID_TWO, 245, 2],
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it('falls back to the public playlist page when the API fails', async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      if (input.toString().includes('googleapis.com')) {
        throw new Error('network down');
      }
      return new Response(playlistPage(), { status: 200 });
    });
    const service = createYouTubeService({ apiKey: 'bad-key', fetchImpl });
    const playlist = await service.getPlaylist(PLAYLIST_ID);

    expect(playlist).toMatchObject({
      id: PLAYLIST_ID,
      title: 'Kolekcija',
      channelTitle: 'LXST CXNTURY',
      videoCount: 1,
    });
    expect(playlist.items[0]).toMatchObject({ videoId: VIDEO_ID, durationSeconds: 222 });
  });

  it('scrapes the playlist page without an API key', async () => {
    const fetchImpl = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(
      async () => new Response(playlistPage(), { status: 200 })
    );
    const service = createYouTubeService({ fetchImpl });

    await expect(service.getPlaylist(PLAYLIST_ID)).resolves.toMatchObject({ title: 'Kolekcija' });
    expect(fetchImpl.mock.calls[0]?.[0].toString()).toContain('youtube.com/playlist');
  });

  it('rejects invalid playlist IDs and reports missing playlists', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ items: [] }));
    const service = createYouTubeService({ apiKey: 'test-key', fetchImpl });

    await expect(service.getPlaylist('short')).rejects.toMatchObject({ code: 'invalid_input' });
    await expect(service.getPlaylist(PLAYLIST_ID)).rejects.toMatchObject({ code: 'not_found' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
