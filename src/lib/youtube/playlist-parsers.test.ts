import { describe, expect, it } from 'vitest';
import {
  extractInitialData,
  parseApiPlaylistCounts,
  parseApiPlaylistHeader,
  parseApiPlaylistItems,
  parseApiSearchCatalog,
  parsePlaylistPage,
  parseSearchCatalog,
} from './parsers';

const VIDEO_ID = 'dQw4w9WgXcQ';
const VIDEO_ID_TWO = '9bZkp7q19f0';
const PLAYLIST_ID = 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-';

function page(data: unknown) {
  return `<html><body><script>var ytInitialData = ${JSON.stringify(data)};</script></body></html>`;
}

describe('parseSearchCatalog', () => {
  it('parses video renderers and both playlist card formats', () => {
    const html = page({
      contents: [
        {
          videoRenderer: {
            videoId: VIDEO_ID,
            title: { simpleText: 'A video' },
            ownerText: { simpleText: 'A channel' },
            thumbnail: {
              thumbnails: [{ url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` }],
            },
            lengthText: { simpleText: '2:48' },
          },
        },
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
                        { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg?sqp=test` },
                      ],
                    },
                  },
                },
              },
            },
            metadata: {
              lockupMetadataViewModel: {
                title: { content: 'LXST CXNTURY — Kolekcija' },
                metadata: {
                  contentMetadataViewModel: {
                    metadataRows: [
                      {
                        metadataParts: [
                          { text: { content: 'LXST CXNTURY' } },
                          { text: { content: 'Playlist' } },
                        ],
                      },
                    ],
                  },
                },
              },
            },
          },
        },
        {
          playlistRenderer: {
            playlistId: 'PLlegacy000000000000000000000000',
            title: { simpleText: 'Legacy playlist' },
            shortBylineText: { runs: [{ text: 'Legacy channel' }] },
            thumbnails: [
              { thumbnails: [{ url: `https://i.ytimg.com/vi/${VIDEO_ID_TWO}/hqdefault.jpg` }] },
            ],
            videoCountText: { runs: [{ text: '24' }, { text: ' videos' }] },
          },
        },
      ],
    });

    const catalog = parseSearchCatalog(html);

    expect(catalog.videos).toEqual([
      {
        id: VIDEO_ID,
        title: 'A video',
        channelTitle: 'A channel',
        thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
        durationSeconds: 168,
      },
    ]);

    expect(catalog.playlists).toEqual([
      {
        id: PLAYLIST_ID,
        title: 'LXST CXNTURY — Kolekcija',
        channelTitle: 'LXST CXNTURY',
        thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg?sqp=test`,
        videoCount: null,
      },
      {
        id: 'PLlegacy000000000000000000000000',
        title: 'Legacy playlist',
        channelTitle: 'Legacy channel',
        thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID_TWO}/hqdefault.jpg`,
        videoCount: 24,
      },
    ]);
  });

  it('parses modern video lockups and deduplicates video IDs', () => {
    const lockup = {
      contentId: VIDEO_ID,
      contentType: 'LOCKUP_CONTENT_TYPE_VIDEO',
      contentImage: {
        thumbnailViewModel: {
          image: {
            sources: [{ url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` }],
          },
          overlays: [
            {
              thumbnailBottomOverlayViewModel: {
                badges: [{ thumbnailBadgeViewModel: { text: '3:05' } }],
              },
            },
          ],
        },
      },
      metadata: {
        lockupMetadataViewModel: {
          title: { content: 'Lockup video' },
          metadata: {
            contentMetadataViewModel: {
              metadataRows: [{ metadataParts: [{ text: { content: 'Lockup channel' } }] }],
            },
          },
        },
      },
    };

    const catalog = parseSearchCatalog(
      page({ contents: [{ videoRenderer: { videoId: VIDEO_ID } }, { lockupViewModel: lockup }] })
    );

    expect(catalog.videos).toEqual([
      {
        id: VIDEO_ID,
        title: 'Lockup video',
        channelTitle: 'Lockup channel',
        thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
        durationSeconds: 185,
      },
    ]);
  });

  it('returns empty results when the initial data is absent', () => {
    expect(parseSearchCatalog('<html></html>')).toEqual({ videos: [], playlists: [] });
  });
});

describe('parsePlaylistPage', () => {
  it('parses playlist header metadata and items', () => {
    const html = page({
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
          stats: [{ runs: [{ text: '2' }, { text: ' videos' }] }],
        },
        playlistSidebarSecondaryInfoRenderer: {
          videoOwner: {
            videoOwnerRenderer: { title: { runs: [{ text: 'LXST CXNTURY' }] } },
          },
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
                  thumbnails: [
                    { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg?sqp=one` },
                  ],
                },
              },
            },
            {
              playlistVideoRenderer: {
                videoId: VIDEO_ID_TWO,
                title: { simpleText: 'Second track' },
                shortBylineText: { simpleText: 'Guest' },
                lengthSeconds: '245',
                thumbnail: {
                  thumbnails: [{ url: 'https://example.com/not-allowed.jpg' }],
                },
              },
            },
          ],
        },
      },
    });

    expect(parsePlaylistPage(html, PLAYLIST_ID)).toEqual({
      id: PLAYLIST_ID,
      title: 'Kolekcija',
      channelTitle: 'LXST CXNTURY',
      thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
      videoCount: 2,
      items: [
        {
          videoId: VIDEO_ID,
          title: 'First track',
          channelTitle: 'LXST CXNTURY',
          thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg?sqp=one`,
          durationSeconds: 222,
          position: 1,
        },
        {
          videoId: VIDEO_ID_TWO,
          title: 'Second track',
          channelTitle: 'Guest',
          thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID_TWO}/hqdefault.jpg`,
          durationSeconds: 245,
          position: 2,
        },
      ],
    });
  });

  it('parses modern lockup-based playlist pages', () => {
    const html = page({
      metadata: { playlistMetadataRenderer: { title: 'Kolekcija' } },
      list: {
        contents: [
          {
            lockupViewModel: {
              contentId: VIDEO_ID,
              contentType: 'LOCKUP_CONTENT_TYPE_VIDEO',
              contentImage: {
                thumbnailViewModel: {
                  image: {
                    sources: [{ url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` }],
                  },
                  overlays: [
                    {
                      thumbnailBottomOverlayViewModel: {
                        badges: [{ thumbnailBadgeViewModel: { text: '4:05' } }],
                      },
                    },
                  ],
                },
              },
              metadata: {
                lockupMetadataViewModel: {
                  title: { content: 'Lockup track' },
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
      },
    });

    expect(parsePlaylistPage(html, PLAYLIST_ID)).toEqual({
      id: PLAYLIST_ID,
      title: 'Kolekcija',
      channelTitle: 'YouTube',
      thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
      videoCount: 1,
      items: [
        {
          videoId: VIDEO_ID,
          title: 'Lockup track',
          channelTitle: 'LXST CXNTURY',
          thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
          durationSeconds: 245,
          position: 1,
        },
      ],
    });
  });

  it('returns null when the page has no playlist data', () => {
    expect(parsePlaylistPage('<html></html>', PLAYLIST_ID)).toBeNull();
    expect(parsePlaylistPage(page({ metadata: {} }), PLAYLIST_ID)).toBeNull();
  });
});

describe('YouTube Data API playlist parsers', () => {
  it('parses mixed video and playlist search responses', () => {
    const payload = {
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
            thumbnails: { high: { url: `https://i.ytimg.com/vi/${VIDEO_ID_TWO}/hqdefault.jpg` } },
          },
        },
      ],
    };

    expect(parseApiSearchCatalog(payload)).toEqual({
      videos: [
        {
          id: VIDEO_ID,
          title: 'A video',
          channelTitle: 'A channel',
          thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
          durationSeconds: null,
        },
      ],
      playlists: [
        {
          id: PLAYLIST_ID,
          title: 'A playlist',
          channelTitle: 'A channel',
          thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID_TWO}/hqdefault.jpg`,
          videoCount: null,
        },
      ],
    });
  });

  it('parses playlist counts, headers, and paged items', () => {
    expect(
      parseApiPlaylistCounts({
        items: [{ id: PLAYLIST_ID, contentDetails: { itemCount: 12 } }],
      }).get(PLAYLIST_ID)
    ).toBe(12);

    expect(
      parseApiPlaylistHeader(
        {
          items: [
            {
              id: PLAYLIST_ID,
              snippet: {
                title: 'Kolekcija',
                channelTitle: 'LXST CXNTURY',
                thumbnails: { high: { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` } },
              },
              contentDetails: { itemCount: 12 },
            },
          ],
        },
        PLAYLIST_ID
      )
    ).toEqual({
      id: PLAYLIST_ID,
      title: 'Kolekcija',
      channelTitle: 'LXST CXNTURY',
      thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
      videoCount: 12,
    });

    const itemsPage = parseApiPlaylistItems({
      nextPageToken: 'next-page',
      items: [
        {
          snippet: {
            title: 'First track',
            videoOwnerChannelTitle: 'LXST CXNTURY',
            thumbnails: { medium: { url: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg` } },
          },
          contentDetails: { videoId: VIDEO_ID },
        },
        {
          snippet: { title: 'Private video' },
          contentDetails: { videoId: VIDEO_ID_TWO },
        },
      ],
    });

    expect(itemsPage).toEqual({
      nextPageToken: 'next-page',
      items: [
        {
          videoId: VIDEO_ID,
          title: 'First track',
          channelTitle: 'LXST CXNTURY',
          thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
          durationSeconds: null,
          position: 1,
        },
      ],
    });

    expect(parseApiPlaylistHeader({ items: [] }, PLAYLIST_ID)).toBeNull();
  });
});

describe('extractInitialData with playlist pages', () => {
  it('reads JSON after the initial data marker', () => {
    expect(extractInitialData(page({ metadata: { title: 'x' } }))).toEqual({
      metadata: { title: 'x' },
    });
  });
});
