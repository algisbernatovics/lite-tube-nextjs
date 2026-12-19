import http from 'node:http';

const PORT = Number(process.env.FIXTURE_PORT || 4010);
const API_KEY = 'test-key';

const VIDEOS = [
  {
    id: 'vidTrend001',
    title: 'Midnight Drive Mix',
    channelTitle: 'Revive Music',
    duration: 'PT1H2M3S',
    viewCount: '69600000',
    publishedAt: '2026-01-02T03:04:05Z',
    description:
      'A continuous mix for late drives.\n\n0:00 Intro\n3:12 Neon Roads\n1:04:20 Finale',
  },
  {
    id: 'vidTrend002',
    title: 'Rainy Night Focus — Lo-Fi Study Beats',
    channelTitle: 'JsVibes Music',
    duration: 'PT2H5M',
    viewCount: '1234000',
    publishedAt: '2026-02-03T04:05:06Z',
    description: 'Slow beats for focused evenings.',
  },
  {
    id: 'vidTrend003',
    title: 'Rooftop Dusk Session',
    channelTitle: 'Supremacy Sounds',
    duration: 'PT48M15S',
    viewCount: '210000',
    publishedAt: '2026-03-04T05:06:07Z',
    description: 'Live session recorded at sunset.',
  },
  {
    id: 'vidLofi0001',
    title: 'Late Night Vinyl Sessions',
    channelTitle: 'Music Hunter',
    duration: 'PT1H12M8S',
    viewCount: '880000',
    publishedAt: '2026-04-05T06:07:08Z',
    description: 'Warm records for quiet rooms.',
  },
  {
    id: 'vidLofi0002',
    title: 'Morning Acoustic',
    channelTitle: 'Morning Serenity',
    duration: 'PT41M20S',
    viewCount: '540000',
    publishedAt: '2026-05-06T07:08:09Z',
    description: 'Unplugged tracks for slow mornings.',
  },
];

const PLAYLISTS = [
  {
    id: 'PLtest0000000001',
    title: 'LXST CXNTURY — Kolekcija',
    channelTitle: 'LXST CXNTURY',
    videoIds: ['vidTrend001', 'vidTrend002', 'vidTrend003'],
  },
  {
    id: 'PLtest0000000002',
    title: 'Night Drive Archive',
    channelTitle: 'Phonk Archive',
    videoIds: ['vidLofi0001', 'vidLofi0002'],
  },
];

function thumbnail(videoId) {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

function searchVideos(query) {
  const normalized = query.toLowerCase();

  if (normalized.includes('zzz')) {
    return [];
  }

  if (normalized.includes('lofi') || normalized.includes('acoustic')) {
    return VIDEOS.filter((video) => video.id.startsWith('vidLofi'));
  }

  return VIDEOS.filter((video) => video.id.startsWith('vidTrend'));
}

function searchPlaylists(query) {
  return query.toLowerCase().includes('lxst') ? PLAYLISTS : [];
}

function playlistItems(playlist) {
  return playlist.videoIds
    .map((videoId) => VIDEOS.find((video) => video.id === videoId))
    .filter(Boolean);
}

function searchItem(video) {
  return {
    id: { kind: 'youtube#video', videoId: video.id },
    snippet: {
      title: video.title,
      channelTitle: video.channelTitle,
      thumbnails: {
        high: { url: thumbnail(video.id) },
      },
    },
  };
}

function playlistSearchItem(playlist) {
  const cover = playlistItems(playlist)[0];

  return {
    id: { kind: 'youtube#playlist', playlistId: playlist.id },
    snippet: {
      title: playlist.title,
      channelTitle: playlist.channelTitle,
      thumbnails: {
        high: { url: thumbnail(cover?.id ?? 'vidTrend001') },
      },
    },
  };
}

function videoItem(video) {
  return {
    id: video.id,
    snippet: {
      title: video.title,
      channelTitle: video.channelTitle,
      description: video.description,
      publishedAt: video.publishedAt,
      thumbnails: {
        high: { url: thumbnail(video.id) },
      },
    },
    contentDetails: { duration: video.duration },
    statistics: { viewCount: video.viewCount },
  };
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'content-type': 'application/json',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function sendHtml(response, html) {
  response.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(html);
}

function scrapeSearchPage(query) {
  const contents = [
    ...searchPlaylists(query).map((playlist) => ({
      lockupViewModel: {
        contentId: playlist.id,
        contentType: 'LOCKUP_CONTENT_TYPE_PLAYLIST',
        contentImage: {
          collectionThumbnailViewModel: {
            primaryThumbnail: {
              thumbnailViewModel: {
                image: {
                  sources: [{ url: thumbnail(playlist.videoIds[0] ?? 'vidTrend001') }],
                },
              },
            },
          },
        },
        metadata: {
          lockupMetadataViewModel: {
            title: { content: playlist.title },
            metadata: {
              contentMetadataViewModel: {
                metadataRows: [
                  {
                    metadataParts: [
                      { text: { content: playlist.channelTitle } },
                      { text: { content: 'Playlist' } },
                    ],
                  },
                ],
              },
            },
          },
        },
      },
    })),
    ...searchVideos(query).map((video) => ({
      videoRenderer: {
        videoId: video.id,
        title: { simpleText: video.title },
        ownerText: { simpleText: video.channelTitle },
        lengthText: { simpleText: '1:02:03' },
        thumbnail: { thumbnails: [{ url: thumbnail(video.id) }] },
      },
    })),
  ];

  return `<html><script>var ytInitialData = ${JSON.stringify({ contents })};</script></html>`;
}

function scrapePlaylistPage(playlist) {
  const videos = playlistItems(playlist);
  const first = videos[0];

  const data = {
    metadata: { playlistMetadataRenderer: { title: playlist.title } },
    sidebar: {
      playlistSidebarPrimaryInfoRenderer: {
        thumbnailRenderer: {
          playlistVideoThumbnailRenderer: {
            thumbnail: {
              thumbnails: [{ url: thumbnail(first?.id ?? 'vidTrend001') }],
            },
          },
        },
        title: { runs: [{ text: playlist.title }] },
        stats: [{ runs: [{ text: String(videos.length) }, { text: ' videos' }] }],
      },
      playlistSidebarSecondaryInfoRenderer: {
        videoOwner: {
          videoOwnerRenderer: { title: { runs: [{ text: playlist.channelTitle }] } },
        },
      },
    },
    list: {
      playlistVideoListRenderer: {
        contents: videos.map((video) => ({
          playlistVideoRenderer: {
            videoId: video.id,
            title: { runs: [{ text: video.title }] },
            shortBylineText: { runs: [{ text: video.channelTitle }] },
            lengthText: { simpleText: '2:00' },
            thumbnail: { thumbnails: [{ url: thumbnail(video.id) }] },
          },
        })),
      },
    },
  };

  return `<html><script>var ytInitialData = ${JSON.stringify(data)};</script></html>`;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://127.0.0.1:${PORT}`);

  if (url.pathname === '/health') {
    response.writeHead(200);
    response.end('ok');
    return;
  }

  if (url.pathname === '/results') {
    sendHtml(response, scrapeSearchPage(url.searchParams.get('search_query') ?? ''));
    return;
  }

  if (url.pathname === '/playlist') {
    const playlist = PLAYLISTS.find((item) => item.id === url.searchParams.get('list'));

    if (!playlist) {
      response.writeHead(404);
      response.end('not found');
      return;
    }

    sendHtml(response, scrapePlaylistPage(playlist));
    return;
  }

  if (url.pathname === '/oembed') {
    const videoId = new URL(url.searchParams.get('url') ?? '').searchParams.get('v');
    const video = VIDEOS.find((item) => item.id === videoId);

    if (!video) {
      response.writeHead(404);
      response.end('not found');
      return;
    }

    sendJson(response, 200, {
      title: video.title,
      author_name: video.channelTitle,
      thumbnail_url: thumbnail(video.id),
    });
    return;
  }

  if (url.pathname === '/youtube/v3/search') {
    if (url.searchParams.get('key') !== API_KEY) {
      sendJson(response, 403, { error: { message: 'Invalid API key' } });
      return;
    }

    const query = url.searchParams.get('q') ?? '';
    const type = url.searchParams.get('type') ?? 'video';
    const items = searchVideos(query).map(searchItem);

    if (type.includes('playlist')) {
      items.push(...searchPlaylists(query).map(playlistSearchItem));
    }

    sendJson(response, 200, { items });
    return;
  }

  if (url.pathname === '/youtube/v3/videos') {
    if (url.searchParams.get('key') !== API_KEY) {
      sendJson(response, 403, { error: { message: 'Invalid API key' } });
      return;
    }

    const part = url.searchParams.get('part') ?? '';
    const ids = (url.searchParams.get('id') ?? '').split(',').filter(Boolean);
    const matches = VIDEOS.filter((video) => ids.includes(video.id));

    if (part === 'contentDetails') {
      sendJson(response, 200, {
        items: matches.map((video) => ({
          id: video.id,
          contentDetails: { duration: video.duration },
        })),
      });
      return;
    }

    sendJson(response, 200, { items: matches.map(videoItem) });
    return;
  }

  if (url.pathname === '/youtube/v3/playlists') {
    if (url.searchParams.get('key') !== API_KEY) {
      sendJson(response, 403, { error: { message: 'Invalid API key' } });
      return;
    }

    const part = url.searchParams.get('part') ?? '';
    const ids = (url.searchParams.get('id') ?? '').split(',').filter(Boolean);
    const matches = PLAYLISTS.filter((playlist) => ids.includes(playlist.id));

    if (!part.includes('snippet')) {
      sendJson(response, 200, {
        items: matches.map((playlist) => ({
          id: playlist.id,
          contentDetails: { itemCount: playlist.videoIds.length },
        })),
      });
      return;
    }

    sendJson(response, 200, {
      items: matches.map((playlist) => ({
        id: playlist.id,
        snippet: {
          title: playlist.title,
          channelTitle: playlist.channelTitle,
          thumbnails: { high: { url: thumbnail(playlist.videoIds[0] ?? 'vidTrend001') } },
        },
        contentDetails: { itemCount: playlist.videoIds.length },
      })),
    });
    return;
  }

  if (url.pathname === '/youtube/v3/playlistItems') {
    if (url.searchParams.get('key') !== API_KEY) {
      sendJson(response, 403, { error: { message: 'Invalid API key' } });
      return;
    }

    const playlist = PLAYLISTS.find(
      (item) => item.id === url.searchParams.get('playlistId')
    );

    if (!playlist) {
      sendJson(response, 200, { items: [] });
      return;
    }

    sendJson(response, 200, {
      items: playlistItems(playlist).map((video) => ({
        snippet: {
          title: video.title,
          videoOwnerChannelTitle: video.channelTitle,
          thumbnails: { medium: { url: thumbnail(video.id) } },
        },
        contentDetails: { videoId: video.id },
      })),
    });
    return;
  }

  sendJson(response, 404, { error: 'not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Fixture YouTube API listening on http://127.0.0.1:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
