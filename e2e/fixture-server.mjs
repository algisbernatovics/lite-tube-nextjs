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

function searchItem(video) {
  return {
    id: { videoId: video.id },
    snippet: {
      title: video.title,
      channelTitle: video.channelTitle,
      thumbnails: {
        high: { url: thumbnail(video.id) },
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

function scrapePage(query) {
  const renderers = searchVideos(query).map((video) => ({
    videoRenderer: {
      videoId: video.id,
      title: { simpleText: video.title },
      ownerText: { simpleText: video.channelTitle },
      lengthText: { simpleText: '1:02:03' },
      thumbnail: { thumbnails: [{ url: thumbnail(video.id) }] },
    },
  }));

  return `<html><script>var ytInitialData = ${JSON.stringify({ contents: renderers })};</script></html>`;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://127.0.0.1:${PORT}`);

  if (url.pathname === '/health') {
    response.writeHead(200);
    response.end('ok');
    return;
  }

  if (url.pathname === '/results') {
    sendHtml(response, scrapePage(url.searchParams.get('search_query') ?? ''));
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

    sendJson(response, 200, {
      items: searchVideos(url.searchParams.get('q') ?? '').map(searchItem),
    });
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
