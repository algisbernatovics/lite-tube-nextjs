import axios from 'axios';
import { isYouTubeVideoId } from '@/lib/youtube-input';

const AXIOS_TIMEOUT_MS = 8_000;
const API_MAX_RESPONSE_BYTES = 1_000_000;
const HTML_MAX_RESPONSE_BYTES = 5_000_000;

const YOUTUBE_HEADERS = {
  'User-Agent': 'Mozilla/5.0',
};

type YoutubeApiResponse<T> = {
  data: T;
};

type SearchResultItem = {
  id: { videoId: string };
  snippet: {
    title: string;
    description?: string;
    channelTitle: string;
    publishedAt?: string;
    thumbnails: {
      default?: { url: string };
      medium?: { url: string };
      high?: { url: string };
    };
  };
};

type VideoDetailsItem = {
  id: string;
  snippet: {
    title: string;
    description: string;
    channelTitle: string;
    thumbnails: {
      default?: { url: string };
      high?: { url: string };
      standard?: { url: string };
      maxres?: { url: string };
    };
  };
  statistics: {
    viewCount: string;
  };
};

function getApiKey() {
  return process.env.YOUTUBE_API_KEY;
}

function extractJson(html: string, pattern: RegExp) {
  const match = html.match(pattern);

  if (!match) {
    return null;
  }

  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function collectByKey(value: unknown, key: string, results: unknown[] = []) {
  if (!value || typeof value !== 'object') {
    return results;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectByKey(item, key, results));
    return results;
  }

  const record = value as Record<string, unknown>;

  if (key in record) {
    results.push(record[key]);
  }

  Object.values(record).forEach((item) => collectByKey(item, key, results));
  return results;
}

function textFromRuns(value: unknown) {
  if (!value || typeof value !== 'object') {
    return '';
  }

  const record = value as { simpleText?: string; runs?: Array<{ text?: string }> };

  if (record.simpleText) {
    return record.simpleText;
  }

  if (record.runs) {
    return record.runs.map((item) => item.text || '').join('');
  }

  return '';
}

async function fetchHtml(url: string, params: Record<string, string>) {
  const response = await axios.get<string>(url, {
    params,
    headers: YOUTUBE_HEADERS,
    timeout: AXIOS_TIMEOUT_MS,
    maxContentLength: HTML_MAX_RESPONSE_BYTES,
  });

  return response.data;
}

async function scrapeSearchVideos(query: string): Promise<YoutubeApiResponse<{ items: SearchResultItem[] }>> {
  const html = await fetchHtml('https://www.youtube.com/results', { search_query: query });
  const data =
    extractJson(html, /var ytInitialData = (\{[\s\S]*?\});/) ||
    extractJson(html, /ytInitialData\s*=\s*(\{[\s\S]*?\});/);

  if (!data) {
    throw new Error('Unable to parse YouTube search results');
  }

  const videoRenderers = collectByKey(data, 'videoRenderer') as Array<Record<string, unknown>>;
  const items = videoRenderers
    .map((renderer) => {
      const videoId = typeof renderer.videoId === 'string' ? renderer.videoId : null;

      if (!isYouTubeVideoId(videoId)) {
        return null;
      }

      const thumbnailList =
        ((renderer.thumbnail as { thumbnails?: Array<{ url: string }> } | undefined)?.thumbnails) || [];
      const mediumThumb = thumbnailList[1]?.url || thumbnailList[0]?.url;
      const highThumb = thumbnailList.at(-1)?.url || mediumThumb;

      return {
        id: { videoId },
        snippet: {
          title: textFromRuns(renderer.title),
          description: textFromRuns(renderer.descriptionSnippet),
          channelTitle: textFromRuns(renderer.ownerText),
          publishedAt: textFromRuns(renderer.publishedTimeText),
          thumbnails: {
            default: thumbnailList[0] ? { url: thumbnailList[0].url } : undefined,
            medium: mediumThumb ? { url: mediumThumb } : undefined,
            high: highThumb ? { url: highThumb } : undefined,
          },
        },
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 20);

  return { data: { items } };
}

async function scrapeVideoDetails(id: string): Promise<YoutubeApiResponse<{ items: VideoDetailsItem[] }>> {
  if (!isYouTubeVideoId(id)) {
    return { data: { items: [] } };
  }

  const { data } = await axios.get<{
    title: string;
    author_name: string;
    thumbnail_url: string;
  }>('https://www.youtube.com/oembed', {
    params: {
      url: `https://www.youtube.com/watch?v=${id}`,
      format: 'json',
    },
    headers: YOUTUBE_HEADERS,
    timeout: AXIOS_TIMEOUT_MS,
    maxContentLength: API_MAX_RESPONSE_BYTES,
  });

  const thumbnailUrl = data.thumbnail_url;
  const item: VideoDetailsItem = {
    id,
    snippet: {
      title: data.title,
      description: '',
      channelTitle: data.author_name,
      thumbnails: {
        default: thumbnailUrl ? { url: thumbnailUrl } : undefined,
        high: thumbnailUrl ? { url: thumbnailUrl } : undefined,
        standard: thumbnailUrl ? { url: thumbnailUrl } : undefined,
        maxres: thumbnailUrl ? { url: thumbnailUrl } : undefined,
      },
    },
    statistics: {
      viewCount: '0',
    },
  };

  return { data: { items: [item] } };
}

export async function searchVideos(query: string): Promise<YoutubeApiResponse<{ items: SearchResultItem[] }>> {
  const apiKey = getApiKey();

  if (apiKey) {
    try {
      const response = await axios.get<{ items: SearchResultItem[] }>('https://www.googleapis.com/youtube/v3/search', {
        params: {
          part: 'snippet',
          q: query,
          type: 'video',
          maxResults: 20,
          key: apiKey,
        },
        timeout: AXIOS_TIMEOUT_MS,
        maxContentLength: API_MAX_RESPONSE_BYTES,
      });

      return {
        data: {
          items: response.data.items.filter((item) => isYouTubeVideoId(item.id?.videoId)),
        },
      };
    } catch {
      // Fall through to scrape-based search.
    }
  }

  return scrapeSearchVideos(query);
}

export async function getVideoDetails(id: string): Promise<YoutubeApiResponse<{ items: VideoDetailsItem[] }>> {
  if (!isYouTubeVideoId(id)) {
    return { data: { items: [] } };
  }

  const apiKey = getApiKey();

  if (apiKey) {
    try {
      const response = await axios.get<{ items: VideoDetailsItem[] }>('https://www.googleapis.com/youtube/v3/videos', {
        params: {
          part: 'snippet,contentDetails,statistics',
          id,
          key: apiKey,
        },
        timeout: AXIOS_TIMEOUT_MS,
        maxContentLength: API_MAX_RESPONSE_BYTES,
      });

      return { data: response.data };
    } catch {
      // Fall through to scrape-based details.
    }
  }

  return scrapeVideoDetails(id);
}
