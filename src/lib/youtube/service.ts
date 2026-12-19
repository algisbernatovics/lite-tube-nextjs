import { isYouTubeVideoId, normalizeSearchQuery } from './input';
import {
  extractInitialData,
  parseApiDurations,
  parseApiSearchResponse,
  parseApiVideoResponse,
  parseOEmbedVideo,
  parseSearchPage,
} from './parsers';
import type { SearchVideo, VideoDetails } from './types';

const API_BASE_URL = 'https://www.googleapis.com/youtube/v3';
const YOUTUBE_ORIGIN = 'https://www.youtube.com';
const REQUEST_TIMEOUT_MS = 8_000;
const API_MAX_RESULTS = 20;

const SEARCH_REVALIDATE_SECONDS = 300;
const VIDEO_REVALIDATE_SECONDS = 3600;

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

  const results = parseApiSearchResponse(
    await fetchJson(fetchImpl, searchUrl, SEARCH_REVALIDATE_SECONDS)
  );

  if (results.length === 0) {
    return results;
  }

  try {
    const videosUrl = new URL(`${apiBaseUrl}/videos`);
    videosUrl.searchParams.set('part', 'contentDetails');
    videosUrl.searchParams.set('id', results.map((video) => video.id).join(','));
    videosUrl.searchParams.set('key', apiKey);

    const durations = parseApiDurations(
      await fetchJson(fetchImpl, videosUrl, SEARCH_REVALIDATE_SECONDS)
    );

    return results.map((video) => ({
      ...video,
      durationSeconds: durations.get(video.id) ?? video.durationSeconds,
    }));
  } catch {
    return results;
  }
}

async function searchWithScrape(
  fetchImpl: typeof fetch,
  webOrigin: string,
  query: string
): Promise<SearchVideo[]> {
  const url = new URL(`${webOrigin}/results`);
  url.searchParams.set('search_query', query);

  const response = await fetchWithTimeout(fetchImpl, url, {
    headers: HTML_HEADERS,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new YouTubeError('YouTube search failed.', 'unavailable');
  }

  let html: string;

  try {
    html = await response.text();
  } catch {
    throw new YouTubeError('YouTube returned an invalid response.', 'unavailable');
  }

  const results = parseSearchPage(html);

  if (results.length === 0 && extractInitialData(html) === null) {
    throw new YouTubeError('YouTube search response could not be parsed.', 'unavailable');
  }

  return results;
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

    return searchWithScrape(fetchImpl, webOrigin, query);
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

  return { searchVideos, getVideo };
}
