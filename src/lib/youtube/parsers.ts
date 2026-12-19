import {
  isYouTubeVideoId,
  parseClockDuration,
  parseDurationSeconds,
} from './input';
import {
  youtubeThumbnailUrl,
  type SearchVideo,
  type VideoDetails,
} from './types';

type UnknownRecord = Record<string, unknown>;

const MAX_SEARCH_RESULTS = 20;
const INITIAL_DATA_MARKERS = ['var ytInitialData = ', 'ytInitialData = ', '"ytInitialData":'];

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function recordField(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined;
}

function textFromRuns(value: unknown): string {
  if (!isRecord(value)) {
    return '';
  }

  if (typeof value.simpleText === 'string') {
    return value.simpleText;
  }

  if (Array.isArray(value.runs)) {
    return value.runs
      .map((run) => (isRecord(run) && typeof run.text === 'string' ? run.text : ''))
      .join('');
  }

  return '';
}

function findJsonObjectAt(text: string, start: number): string | null {
  if (text[start] !== '{') {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }

      continue;
    }

    if (char === '"') {
      inString = true;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;

      if (depth === 0) {
        return text.slice(start, index + 1);
      }
    }
  }

  return null;
}

export function extractInitialData(html: string): unknown | null {
  for (const marker of INITIAL_DATA_MARKERS) {
    let markerIndex = html.indexOf(marker);

    while (markerIndex !== -1) {
      let start = markerIndex + marker.length;

      while (start < html.length && /\s/.test(html[start] ?? '')) {
        start += 1;
      }

      const json = findJsonObjectAt(html, start);

      if (json) {
        try {
          return JSON.parse(json) as unknown;
        } catch {
          // Try the next marker occurrence.
        }
      }

      markerIndex = html.indexOf(marker, markerIndex + marker.length);
    }
  }

  return null;
}

function collectByKey(value: unknown, key: string, results: unknown[] = []): unknown[] {
  if (Array.isArray(value)) {
    value.forEach((item) => collectByKey(item, key, results));
    return results;
  }

  if (!isRecord(value)) {
    return results;
  }

  if (key in value) {
    results.push(value[key]);
  }

  Object.values(value).forEach((item) => collectByKey(item, key, results));
  return results;
}

function isYouTubeThumbnailUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'i.ytimg.com';
  } catch {
    return false;
  }
}

function bestThumbnailUrl(value: unknown): string | null {
  if (!Array.isArray(value)) {
    return null;
  }

  for (let index = value.length - 1; index >= 0; index -= 1) {
    const url = nonEmptyString(recordField(value[index], 'url'));

    if (url && isYouTubeThumbnailUrl(url)) {
      return url;
    }
  }

  return null;
}

export function parseSearchPage(html: string): SearchVideo[] {
  const data = extractInitialData(html);

  if (!data) {
    return [];
  }

  const seen = new Set<string>();
  const results: SearchVideo[] = [];

  for (const candidate of collectByKey(data, 'videoRenderer')) {
    if (!isRecord(candidate) || !isYouTubeVideoId(candidate.videoId)) {
      continue;
    }

    const id = candidate.videoId;
    const title = nonEmptyString(textFromRuns(candidate.title));
    const channelTitle =
      nonEmptyString(textFromRuns(candidate.ownerText)) ??
      nonEmptyString(textFromRuns(candidate.longBylineText)) ??
      'YouTube';

    if (!title || seen.has(id)) {
      continue;
    }

    seen.add(id);
    results.push({
      id,
      title,
      channelTitle,
      thumbnailUrl:
        bestThumbnailUrl(recordField(candidate.thumbnail, 'thumbnails')) ??
        youtubeThumbnailUrl(id),
      durationSeconds: parseClockDuration(textFromRuns(candidate.lengthText)),
    });

    if (results.length === MAX_SEARCH_RESULTS) {
      break;
    }
  }

  return results;
}

function thumbnailFromSnippet(snippet: unknown, videoId: string) {
  const thumbnails = recordField(snippet, 'thumbnails');

  for (const size of ['maxres', 'standard', 'high', 'medium', 'default']) {
    const url = nonEmptyString(recordField(recordField(thumbnails, size), 'url'));

    if (url && isYouTubeThumbnailUrl(url)) {
      return url;
    }
  }

  return youtubeThumbnailUrl(videoId);
}

export function parseApiSearchResponse(payload: unknown): SearchVideo[] {
  const items = recordField(payload, 'items');

  if (!Array.isArray(items)) {
    return [];
  }

  const results: SearchVideo[] = [];

  for (const item of items) {
    const id = recordField(item, 'id');
    const videoId = recordField(id, 'videoId');

    if (!isYouTubeVideoId(videoId)) {
      continue;
    }

    const snippet = recordField(item, 'snippet');
    const title = nonEmptyString(recordField(snippet, 'title'));
    const channelTitle = nonEmptyString(recordField(snippet, 'channelTitle'));

    if (!title || !channelTitle) {
      continue;
    }

    results.push({
      id: videoId,
      title,
      channelTitle,
      thumbnailUrl: thumbnailFromSnippet(snippet, videoId),
      durationSeconds: null,
    });
  }

  return results.slice(0, MAX_SEARCH_RESULTS);
}

export function parseApiVideoResponse(payload: unknown): VideoDetails | null {
  const items = recordField(payload, 'items');

  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const item = items[0];
  const id = recordField(item, 'id');

  if (!isYouTubeVideoId(id)) {
    return null;
  }

  const snippet = recordField(item, 'snippet');
  const title = nonEmptyString(recordField(snippet, 'title'));
  const channelTitle = nonEmptyString(recordField(snippet, 'channelTitle'));

  if (!title || !channelTitle) {
    return null;
  }

  const viewCountRaw = recordField(recordField(item, 'statistics'), 'viewCount');
  const parsedViews =
    typeof viewCountRaw === 'string' || typeof viewCountRaw === 'number'
      ? Number(viewCountRaw)
      : Number.NaN;

  return {
    id,
    title,
    channelTitle,
    thumbnailUrl: thumbnailFromSnippet(snippet, id),
    description: typeof recordField(snippet, 'description') === 'string'
      ? (recordField(snippet, 'description') as string)
      : '',
    durationSeconds: parseDurationSeconds(
      nonEmptyString(recordField(recordField(item, 'contentDetails'), 'duration')) ?? undefined
    ),
    viewCount:
      Number.isFinite(parsedViews) && parsedViews >= 0 ? Math.trunc(parsedViews) : null,
    publishedAt: nonEmptyString(recordField(snippet, 'publishedAt')),
  };
}

export function parseApiDurations(payload: unknown): Map<string, number> {
  const durations = new Map<string, number>();
  const items = recordField(payload, 'items');

  if (!Array.isArray(items)) {
    return durations;
  }

  for (const item of items) {
    const id = recordField(item, 'id');
    const duration = parseDurationSeconds(
      nonEmptyString(recordField(recordField(item, 'contentDetails'), 'duration')) ?? undefined
    );

    if (typeof id === 'string' && duration != null) {
      durations.set(id, duration);
    }
  }

  return durations;
}

export function parseOEmbedVideo(payload: unknown, videoId: string): VideoDetails | null {
  const title = nonEmptyString(recordField(payload, 'title'));
  const channelTitle = nonEmptyString(recordField(payload, 'author_name'));

  if (!title || !channelTitle) {
    return null;
  }

  const thumbnailUrl = nonEmptyString(recordField(payload, 'thumbnail_url'));

  return {
    id: videoId,
    title,
    channelTitle,
    thumbnailUrl:
      thumbnailUrl && isYouTubeThumbnailUrl(thumbnailUrl)
        ? thumbnailUrl
        : youtubeThumbnailUrl(videoId),
    description: '',
    durationSeconds: null,
    viewCount: null,
    publishedAt: null,
  };
}
