import {
  isYouTubePlaylistId,
  isYouTubeVideoId,
  normalizeSearchQuery,
} from './input';
import {
  extractInitialData,
  parseApiDurations,
  parseApiPlaylistCounts,
  parseApiPlaylistHeader,
  parseApiPlaylistItems,
  parseApiSearchCatalog,
  parseApiVideoResponse,
  parseOEmbedVideo,
  parsePlaylistPage,
  parseSearchCatalog,
} from './parsers';
import type {
  PlaylistDetails,
  PlaylistItem,
  SearchCatalog,
  SearchVideo,
  VideoDetails,
} from './types';

const API_BASE_URL = 'https://www.googleapis.com/youtube/v3';
const YOUTUBE_ORIGIN = 'https://www.youtube.com';
const REQUEST_TIMEOUT_MS = 8_000;
const API_MAX_RESULTS = 20;
const API_CATALOG_MAX_RESULTS = 25;
const PLAYLIST_PAGE_SIZE = 50;
const MAX_PLAYLIST_ITEMS = 200;
const DURATION_BATCH_SIZE = 50;

const SEARCH_REVALIDATE_SECONDS = 300;
const VIDEO_REVALIDATE_SECONDS = 3600;
const PLAYLIST_REVALIDATE_SECONDS = 600;

const JSON_HEADERS = {
  Accept: 'application/json',
};

const HTML_HEADERS = {
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'en-US,en;q=0.9',
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

export type YouTubeErrorCode = 'invalid_input' | 'not_found' | 'unavailable';

export class YouTubeError extends Error {
  constructor(
    message: string,
    readonly code: YouTubeErrorCode
  ) {
    super(message);
    this.name = 'YouTubeError';
  }
}

type NextRequestInit = RequestInit & { next?: { revalidate?: number } };

export interface YouTubeServiceOptions {
  apiKey?: string;
  fetchImpl?: typeof fetch;
  apiBaseUrl?: string;
  webOrigin?: string;
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: URL,
  init: NextRequestInit
): Promise<Response> {
  try {
    return await fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new YouTubeError('YouTube is temporarily unavailable.', 'unavailable');
  }
}

async function fetchJson(
  fetchImpl: typeof fetch,
  url: URL,
  revalidate: number
): Promise<unknown> {
  const response = await fetchWithTimeout(fetchImpl, url, {
    headers: JSON_HEADERS,
    next: { revalidate },
  });

  if (!response.ok) {
    throw new YouTubeError('YouTube request failed.', 'unavailable');
  }

  try {
    return (await response.json()) as unknown;
  } catch {
    throw new YouTubeError('YouTube returned an invalid response.', 'unavailable');
  }
}

async function fetchHtml(
  fetchImpl: typeof fetch,
  url: URL
): Promise<string> {
  const response = await fetchWithTimeout(fetchImpl, url, {
    headers: HTML_HEADERS,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new YouTubeError('YouTube page request failed.', 'unavailable');
  }

  try {
    return await response.text();
  } catch {
    throw new YouTubeError('YouTube returned an invalid response.', 'unavailable');
  }
}

async function addApiVideoDurations(
  fetchImpl: typeof fetch,
  apiBaseUrl: string,
  apiKey: string,
  videos: SearchVideo[]
): Promise<SearchVideo[]> {
  if (videos.length === 0) {
    return videos;
  }

  try {
    const videosUrl = new URL(`${apiBaseUrl}/videos`);
    videosUrl.searchParams.set('part', 'contentDetails');
    videosUrl.searchParams.set('id', videos.map((video) => video.id).join(','));
    videosUrl.searchParams.set('key', apiKey);

    const durations = parseApiDurations(
      await fetchJson(fetchImpl, videosUrl, SEARCH_REVALIDATE_SECONDS)
    );

    return videos.map((video) => ({
      ...video,
      durationSeconds: durations.get(video.id) ?? video.durationSeconds,
    }));
  } catch {
    return videos;
  }
}

async function searchWithApi(
  fetchImpl: typeof fetch,
  apiBaseUrl: string,
  apiKey: string,
  query: string
): Promise<SearchVideo[]> {
  const searchUrl = new URL(`${apiBaseUrl}/search`);
  searchUrl.searchParams.set('part', 'snippet');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('maxResults', String(API_MAX_RESULTS));
  searchUrl.searchParams.set('key', apiKey);

  const results = parseApiSearchCatalog(
    await fetchJson(fetchImpl, searchUrl, SEARCH_REVALIDATE_SECONDS)
  ).videos;

  return addApiVideoDurations(fetchImpl, apiBaseUrl, apiKey, results);
}

async function searchCatalogWithApi(
  fetchImpl: typeof fetch,
  apiBaseUrl: string,
  apiKey: string,
  query: string
): Promise<SearchCatalog> {
  const searchUrl = new URL(`${apiBaseUrl}/search`);
  searchUrl.searchParams.set('part', 'snippet');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('type', 'video,playlist');
  searchUrl.searchParams.set('maxResults', String(API_CATALOG_MAX_RESULTS));
  searchUrl.searchParams.set('key', apiKey);

  const catalog = parseApiSearchCatalog(
    await fetchJson(fetchImpl, searchUrl, SEARCH_REVALIDATE_SECONDS)
  );
  const videos = await addApiVideoDurations(fetchImpl, apiBaseUrl, apiKey, catalog.videos);
  let playlists = catalog.playlists;

  if (playlists.length > 0) {
    try {
      const playlistsUrl = new URL(`${apiBaseUrl}/playlists`);
      playlistsUrl.searchParams.set('part', 'contentDetails');
      playlistsUrl.searchParams.set('id', playlists.map((playlist) => playlist.id).join(','));
      playlistsUrl.searchParams.set('key', apiKey);

      const counts = parseApiPlaylistCounts(
        await fetchJson(fetchImpl, playlistsUrl, SEARCH_REVALIDATE_SECONDS)
      );

      playlists = playlists.map((playlist) => ({
        ...playlist,
        videoCount: counts.get(playlist.id) ?? playlist.videoCount,
      }));
    } catch {
      // Playlist counts are optional; keep the search cards without them.
    }
  }

  return { videos, playlists };
}

async function searchCatalogWithScrape(
  fetchImpl: typeof fetch,
  webOrigin: string,
  query: string
): Promise<SearchCatalog> {
  const url = new URL(`${webOrigin}/results`);
  url.searchParams.set('search_query', query);

  const html = await fetchHtml(fetchImpl, url);
  const catalog = parseSearchCatalog(html);

  if (
    catalog.videos.length === 0 &&
    catalog.playlists.length === 0 &&
    extractInitialData(html) === null
  ) {
    throw new YouTubeError('YouTube search response could not be parsed.', 'unavailable');
  }

  return catalog;
}

async function getVideoWithOEmbed(
  fetchImpl: typeof fetch,
  webOrigin: string,
  videoId: string
): Promise<VideoDetails> {
  const url = new URL(`${webOrigin}/oembed`);
  url.searchParams.set('url', `${webOrigin}/watch?v=${videoId}`);
  url.searchParams.set('format', 'json');

  const response = await fetchWithTimeout(fetchImpl, url, {
    headers: JSON_HEADERS,
    next: { revalidate: VIDEO_REVALIDATE_SECONDS },
  });

  if (response.status === 404 || response.status === 400) {
    throw new YouTubeError('Video not found.', 'not_found');
  }

  if (!response.ok) {
    throw new YouTubeError('Video details are temporarily unavailable.', 'unavailable');
  }

  let payload: unknown;

  try {
    payload = (await response.json()) as unknown;
  } catch {
    throw new YouTubeError('YouTube returned an invalid response.', 'unavailable');
  }

  const video = parseOEmbedVideo(payload, videoId);

  if (!video) {
    throw new YouTubeError('YouTube returned an invalid response.', 'unavailable');
  }

  return video;
}

async function addPlaylistItemDurations(
  fetchImpl: typeof fetch,
  apiBaseUrl: string,
  apiKey: string,
  items: PlaylistItem[]
): Promise<PlaylistItem[]> {
  const durations = new Map<string, number>();
  const ids = items.map((item) => item.videoId);

  for (let start = 0; start < ids.length; start += DURATION_BATCH_SIZE) {
    const batch = ids.slice(start, start + DURATION_BATCH_SIZE);

    try {
      const url = new URL(`${apiBaseUrl}/videos`);
      url.searchParams.set('part', 'contentDetails');
      url.searchParams.set('id', batch.join(','));
      url.searchParams.set('key', apiKey);

      const batchDurations = parseApiDurations(
        await fetchJson(fetchImpl, url, PLAYLIST_REVALIDATE_SECONDS)
      );
      batchDurations.forEach((duration, id) => durations.set(id, duration));
    } catch {
      // Durations are optional; leave them empty for this batch.
    }
  }

  return items.map((item) => ({
    ...item,
    durationSeconds: durations.get(item.videoId) ?? item.durationSeconds,
  }));
}

async function getPlaylistWithApi(
  fetchImpl: typeof fetch,
  apiBaseUrl: string,
  apiKey: string,
  playlistId: string
): Promise<PlaylistDetails> {
  const headerUrl = new URL(`${apiBaseUrl}/playlists`);
  headerUrl.searchParams.set('part', 'snippet,contentDetails');
  headerUrl.searchParams.set('id', playlistId);
  headerUrl.searchParams.set('key', apiKey);

  const header = parseApiPlaylistHeader(
    await fetchJson(fetchImpl, headerUrl, PLAYLIST_REVALIDATE_SECONDS),
    playlistId
  );

  if (!header) {
    throw new YouTubeError('Playlist not found.', 'not_found');
  }

  const rawItems: PlaylistItem[] = [];
  let nextPageToken: string | null = null;
  let pageCount = 0;

  do {
    const itemsUrl = new URL(`${apiBaseUrl}/playlistItems`);
    itemsUrl.searchParams.set('part', 'snippet,contentDetails');
    itemsUrl.searchParams.set('playlistId', playlistId);
    itemsUrl.searchParams.set('maxResults', String(PLAYLIST_PAGE_SIZE));
    itemsUrl.searchParams.set('key', apiKey);

    if (nextPageToken) {
      itemsUrl.searchParams.set('pageToken', nextPageToken);
    }

    const page = parseApiPlaylistItems(
      await fetchJson(fetchImpl, itemsUrl, PLAYLIST_REVALIDATE_SECONDS)
    );
    rawItems.push(...page.items);
    nextPageToken = page.nextPageToken;
    pageCount += 1;
  } while (nextPageToken && rawItems.length < MAX_PLAYLIST_ITEMS && pageCount < 10);

  const numberedItems = rawItems
    .slice(0, MAX_PLAYLIST_ITEMS)
    .map((item, index) => ({ ...item, position: index + 1 }));
  const items = await addPlaylistItemDurations(fetchImpl, apiBaseUrl, apiKey, numberedItems);

  return {
    ...header,
    videoCount: header.videoCount ?? items.length,
    items,
  };
}

async function getPlaylistWithScrape(
  fetchImpl: typeof fetch,
  webOrigin: string,
  playlistId: string
): Promise<PlaylistDetails> {
  const url = new URL(`${webOrigin}/playlist`);
  url.searchParams.set('list', playlistId);

  const html = await fetchHtml(fetchImpl, url);

  if (extractInitialData(html) === null) {
    throw new YouTubeError('Playlist details could not be parsed.', 'unavailable');
  }

  const playlist = parsePlaylistPage(html, playlistId);

  if (!playlist) {
    throw new YouTubeError('Playlist not found.', 'not_found');
  }

  return playlist;
}

export function createYouTubeService(options: YouTubeServiceOptions = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiKey = options.apiKey?.trim() || undefined;
  const apiBaseUrl = (options.apiBaseUrl ?? API_BASE_URL).replace(/\/+$/, '');
  const webOrigin = (options.webOrigin ?? YOUTUBE_ORIGIN).replace(/\/+$/, '');

  async function searchVideos(rawQuery: string): Promise<SearchVideo[]> {
    const query = normalizeSearchQuery(rawQuery);

    if (!query) {
      throw new YouTubeError(
        'Search query must be between 1 and 100 characters.',
        'invalid_input'
      );
    }

    if (apiKey) {
      try {
        return await searchWithApi(fetchImpl, apiBaseUrl, apiKey, query);
      } catch {
        // Fall through to the public search page when the API is unavailable.
      }
    }

    return (await searchCatalogWithScrape(fetchImpl, webOrigin, query)).videos;
  }

  async function searchCatalog(rawQuery: string): Promise<SearchCatalog> {
    const query = normalizeSearchQuery(rawQuery);

    if (!query) {
      throw new YouTubeError(
        'Search query must be between 1 and 100 characters.',
        'invalid_input'
      );
    }

    if (apiKey) {
      try {
        return await searchCatalogWithApi(fetchImpl, apiBaseUrl, apiKey, query);
      } catch {
        // Fall through to the public search page when the API is unavailable.
      }
    }

    return searchCatalogWithScrape(fetchImpl, webOrigin, query);
  }

  async function getVideo(videoId: string): Promise<VideoDetails> {
    if (!isYouTubeVideoId(videoId)) {
      throw new YouTubeError('Invalid video ID.', 'invalid_input');
    }

    if (apiKey) {
      const url = new URL(`${apiBaseUrl}/videos`);
      url.searchParams.set('part', 'snippet,contentDetails,statistics');
      url.searchParams.set('id', videoId);
      url.searchParams.set('key', apiKey);

      try {
        const video = parseApiVideoResponse(
          await fetchJson(fetchImpl, url, VIDEO_REVALIDATE_SECONDS)
        );

        if (!video) {
          throw new YouTubeError('Video not found.', 'not_found');
        }

        return video;
      } catch (error) {
        if (error instanceof YouTubeError && error.code === 'not_found') {
          throw error;
        }
        // Fall through to oEmbed for basic metadata when the API is unavailable.
      }
    }

    return getVideoWithOEmbed(fetchImpl, webOrigin, videoId);
  }

  async function getPlaylist(playlistId: string): Promise<PlaylistDetails> {
    if (!isYouTubePlaylistId(playlistId)) {
      throw new YouTubeError('Invalid playlist ID.', 'invalid_input');
    }

    if (apiKey) {
      try {
        return await getPlaylistWithApi(fetchImpl, apiBaseUrl, apiKey, playlistId);
      } catch (error) {
        if (error instanceof YouTubeError && error.code === 'not_found') {
          throw error;
        }
        // Fall through to the public playlist page when the API is unavailable.
      }
    }

    return getPlaylistWithScrape(fetchImpl, webOrigin, playlistId);
  }

  return { searchVideos, searchCatalog, getVideo, getPlaylist };
}
