import {
  isYouTubePlaylistId,
  isYouTubeVideoId,
  parseClockDuration,
  parseDurationSeconds,
} from './input';
import {
  youtubeThumbnailUrl,
  type PlaylistDetails,
  type PlaylistItem,
  type PlaylistSummary,
  type SearchCatalog,
  type SearchVideo,
  type VideoDetails,
} from './types';

type UnknownRecord = Record<string, unknown>;

const MAX_SEARCH_RESULTS = 20;
const MAX_SEARCH_PLAYLISTS = 8;
const MAX_PLAYLIST_ITEMS = 200;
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

function firstRecord(values: unknown[]): UnknownRecord | null {
  return values.find(isRecord) ?? null;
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

function parseCountText(value: string): number | null {
  const match = /(\d[\d.,]*)/.exec(value);

  if (!match) {
    return null;
  }

  const count = Number(match[1]?.replace(/[.,]/g, ''));

  return Number.isFinite(count) && count >= 0 ? Math.trunc(count) : null;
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

function legacyPlaylistThumbnailUrl(renderer: UnknownRecord): string | null {
  const thumbnails = renderer.thumbnails;

  if (!Array.isArray(thumbnails)) {
    return null;
  }

  for (let index = thumbnails.length - 1; index >= 0; index -= 1) {
    const entry = thumbnails[index];

    if (!isRecord(entry)) {
      continue;
    }

    const nested = bestThumbnailUrl(entry.thumbnails);
    if (nested) {
      return nested;
    }

    const url = nonEmptyString(entry.url);
    if (url && isYouTubeThumbnailUrl(url)) {
      return url;
    }
  }

  return null;
}

function lockupMetadataParts(candidate: UnknownRecord): string[] {
  const metadata = recordField(
    recordField(recordField(candidate, 'metadata'), 'lockupMetadataViewModel'),
    'metadata'
  );
  const rows = recordField(
    recordField(metadata, 'contentMetadataViewModel'),
    'metadataRows'
  );

  if (!Array.isArray(rows)) {
    return [];
  }

  const parts: string[] = [];

  for (const row of rows) {
    const metadataParts = recordField(row, 'metadataParts');

    if (!Array.isArray(metadataParts)) {
      continue;
    }

    for (const part of metadataParts) {
      const text = nonEmptyString(recordField(recordField(part, 'text'), 'content'));

      if (text) {
        parts.push(text);
      }
    }
  }

  return parts;
}

function lockupThumbnailUrl(candidate: UnknownRecord, playlist: boolean): string | null {
  const contentImage = recordField(candidate, 'contentImage');

  if (playlist) {
    const collection = recordField(contentImage, 'collectionThumbnailViewModel');
    const primary = recordField(collection, 'primaryThumbnail');

    const fromCollection = bestThumbnailUrl(
      recordField(recordField(recordField(primary, 'thumbnailViewModel'), 'image'), 'sources')
    );

    if (fromCollection) {
      return fromCollection;
    }
  }

  return bestThumbnailUrl(
    recordField(recordField(recordField(contentImage, 'thumbnailViewModel'), 'image'), 'sources')
  );
}

function parseLockupPlaylist(candidate: UnknownRecord): PlaylistSummary | null {
  if (!isYouTubePlaylistId(candidate.contentId)) {
    return null;
  }

  if (
    typeof candidate.contentType !== 'string' ||
    !candidate.contentType.includes('PLAYLIST')
  ) {
    return null;
  }

  const metadata = recordField(
    recordField(candidate, 'metadata'),
    'lockupMetadataViewModel'
  );
  const title = nonEmptyString(recordField(recordField(metadata, 'title'), 'content'));
  const parts = lockupMetadataParts(candidate);
  const countText = parts.find((part) => /^\d[\d.,]*\s+videos?$/i.test(part));

  if (!title) {
    return null;
  }

  return {
    id: candidate.contentId,
    title,
    channelTitle: parts[0] ?? 'YouTube',
    thumbnailUrl: lockupThumbnailUrl(candidate, true),
    videoCount: countText ? parseCountText(countText) : null,
  };
}

function parseLockupVideo(candidate: UnknownRecord): SearchVideo | null {
  if (!isYouTubeVideoId(candidate.contentId) || candidate.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO') {
    return null;
  }

  const metadata = recordField(
    recordField(candidate, 'metadata'),
    'lockupMetadataViewModel'
  );
  const title = nonEmptyString(recordField(recordField(metadata, 'title'), 'content'));

  if (!title) {
    return null;
  }

  let durationSeconds: number | null = null;
  const thumbnailViewModel = recordField(
    recordField(candidate, 'contentImage'),
    'thumbnailViewModel'
  );

  for (const badge of collectByKey(thumbnailViewModel, 'thumbnailBadgeViewModel')) {
    const candidateDuration = parseClockDuration(
      nonEmptyString(recordField(badge, 'text')) ?? undefined
    );

    if (candidateDuration != null) {
      durationSeconds = candidateDuration;
      break;
    }
  }

  return {
    id: candidate.contentId,
    title,
    channelTitle: lockupMetadataParts(candidate)[0] ?? 'YouTube',
    thumbnailUrl:
      lockupThumbnailUrl(candidate, false) ?? youtubeThumbnailUrl(candidate.contentId),
    durationSeconds,
  };
}

function parseLegacyPlaylist(candidate: unknown): PlaylistSummary | null {
  if (!isRecord(candidate) || !isYouTubePlaylistId(candidate.playlistId)) {
    return null;
  }

  const title = nonEmptyString(textFromRuns(candidate.title));

  if (!title) {
    return null;
  }

  const countText = textFromRuns(candidate.videoCountText);

  return {
    id: candidate.playlistId,
    title,
    channelTitle:
      nonEmptyString(textFromRuns(candidate.shortBylineText)) ??
      nonEmptyString(textFromRuns(candidate.longBylineText)) ??
      'YouTube',
    thumbnailUrl: legacyPlaylistThumbnailUrl(candidate),
    videoCount: countText ? parseCountText(countText) : null,
  };
}

function parseVideoRenderer(candidate: unknown): SearchVideo | null {
  if (!isRecord(candidate) || !isYouTubeVideoId(candidate.videoId)) {
    return null;
  }

  const id = candidate.videoId;
  const title = nonEmptyString(textFromRuns(candidate.title));

  if (!title) {
    return null;
  }

  return {
    id,
    title,
    channelTitle:
      nonEmptyString(textFromRuns(candidate.ownerText)) ??
      nonEmptyString(textFromRuns(candidate.longBylineText)) ??
      'YouTube',
    thumbnailUrl:
      bestThumbnailUrl(recordField(candidate.thumbnail, 'thumbnails')) ??
      youtubeThumbnailUrl(id),
    durationSeconds: parseClockDuration(textFromRuns(candidate.lengthText)),
  };
}

export function parseSearchCatalog(html: string): SearchCatalog {
  const data = extractInitialData(html);

  if (!data) {
    return { videos: [], playlists: [] };
  }

  const seenVideos = new Set<string>();
  const videos: SearchVideo[] = [];

  for (const candidate of collectByKey(data, 'videoRenderer')) {
    const video = parseVideoRenderer(candidate);

    if (!video || seenVideos.has(video.id)) {
      continue;
    }

    seenVideos.add(video.id);
    videos.push(video);

    if (videos.length === MAX_SEARCH_RESULTS) {
      break;
    }
  }

  const lockups = collectByKey(data, 'lockupViewModel').filter(isRecord);

  if (videos.length < MAX_SEARCH_RESULTS) {
    for (const candidate of lockups) {
      const video = parseLockupVideo(candidate);

      if (!video || seenVideos.has(video.id)) {
        continue;
      }

      seenVideos.add(video.id);
      videos.push(video);

      if (videos.length === MAX_SEARCH_RESULTS) {
        break;
      }
    }
  }

  const seenPlaylists = new Set<string>();
  const playlists: PlaylistSummary[] = [];

  for (const candidate of lockups) {
    const playlist = parseLockupPlaylist(candidate);

    if (!playlist || seenPlaylists.has(playlist.id)) {
      continue;
    }

    seenPlaylists.add(playlist.id);
    playlists.push(playlist);

    if (playlists.length === MAX_SEARCH_PLAYLISTS) {
      break;
    }
  }

  if (playlists.length < MAX_SEARCH_PLAYLISTS) {
    for (const candidate of collectByKey(data, 'playlistRenderer')) {
      const playlist = parseLegacyPlaylist(candidate);

      if (!playlist || seenPlaylists.has(playlist.id)) {
        continue;
      }

      seenPlaylists.add(playlist.id);
      playlists.push(playlist);

      if (playlists.length === MAX_SEARCH_PLAYLISTS) {
        break;
      }
    }
  }

  return { videos, playlists };
}

export function parseSearchPage(html: string): SearchVideo[] {
  return parseSearchCatalog(html).videos;
}

function findSnippetThumbnail(snippet: unknown): string | null {
  const thumbnails = recordField(snippet, 'thumbnails');

  for (const size of ['maxres', 'standard', 'high', 'medium', 'default']) {
    const url = nonEmptyString(recordField(recordField(thumbnails, size), 'url'));

    if (url && isYouTubeThumbnailUrl(url)) {
      return url;
    }
  }

  return null;
}

function thumbnailFromSnippet(snippet: unknown, videoId: string) {
  return findSnippetThumbnail(snippet) ?? youtubeThumbnailUrl(videoId);
}

function parseApiSearchVideoItem(item: unknown): SearchVideo | null {
  const id = recordField(item, 'id');
  const videoId = recordField(id, 'videoId');

  if (!isYouTubeVideoId(videoId)) {
    return null;
  }

  const snippet = recordField(item, 'snippet');
  const title = nonEmptyString(recordField(snippet, 'title'));
  const channelTitle = nonEmptyString(recordField(snippet, 'channelTitle'));

  if (!title || !channelTitle) {
    return null;
  }

  return {
    id: videoId,
    title,
    channelTitle,
    thumbnailUrl: thumbnailFromSnippet(snippet, videoId),
    durationSeconds: null,
  };
}

function parseApiSearchPlaylistItem(item: unknown): PlaylistSummary | null {
  const id = recordField(item, 'id');
  const playlistId = recordField(id, 'playlistId');

  if (!isYouTubePlaylistId(playlistId)) {
    return null;
  }

  const snippet = recordField(item, 'snippet');
  const title = nonEmptyString(recordField(snippet, 'title'));
  const channelTitle = nonEmptyString(recordField(snippet, 'channelTitle'));

  if (!title || !channelTitle) {
    return null;
  }

  return {
    id: playlistId,
    title,
    channelTitle,
    thumbnailUrl: findSnippetThumbnail(snippet),
    videoCount: null,
  };
}

export function parseApiSearchCatalog(payload: unknown): SearchCatalog {
  const items = recordField(payload, 'items');

  if (!Array.isArray(items)) {
    return { videos: [], playlists: [] };
  }

  const videos: SearchVideo[] = [];
  const playlists: PlaylistSummary[] = [];
  const seenVideos = new Set<string>();
  const seenPlaylists = new Set<string>();

  for (const item of items) {
    const video = parseApiSearchVideoItem(item);

    if (video && !seenVideos.has(video.id) && videos.length < MAX_SEARCH_RESULTS) {
      seenVideos.add(video.id);
      videos.push(video);
      continue;
    }

    const playlist = parseApiSearchPlaylistItem(item);

    if (playlist && !seenPlaylists.has(playlist.id) && playlists.length < MAX_SEARCH_PLAYLISTS) {
      seenPlaylists.add(playlist.id);
      playlists.push(playlist);
    }
  }

  return { videos, playlists };
}

export function parseApiSearchResponse(payload: unknown): SearchVideo[] {
  return parseApiSearchCatalog(payload).videos;
}

export function parseApiPlaylistCounts(payload: unknown): Map<string, number> {
  const counts = new Map<string, number>();
  const items = recordField(payload, 'items');

  if (!Array.isArray(items)) {
    return counts;
  }

  for (const item of items) {
    const id = nonEmptyString(recordField(item, 'id'));
    const rawCount = recordField(recordField(item, 'contentDetails'), 'itemCount');
    const count = typeof rawCount === 'string' ? Number(rawCount) : rawCount;

    if (id && typeof count === 'number' && Number.isFinite(count) && count >= 0) {
      counts.set(id, Math.trunc(count));
    }
  }

  return counts;
}

export function parseApiPlaylistHeader(
  payload: unknown,
  playlistId: string
): PlaylistSummary | null {
  const items = recordField(payload, 'items');

  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const item = items[0];
  const id = isYouTubePlaylistId(recordField(item, 'id'))
    ? (recordField(item, 'id') as string)
    : playlistId;
  const snippet = recordField(item, 'snippet');
  const title = nonEmptyString(recordField(snippet, 'title'));
  const channelTitle = nonEmptyString(recordField(snippet, 'channelTitle'));

  if (!title || !channelTitle || !isYouTubePlaylistId(id)) {
    return null;
  }

  const rawCount = recordField(recordField(item, 'contentDetails'), 'itemCount');
  const count = typeof rawCount === 'string' ? Number(rawCount) : rawCount;

  return {
    id,
    title,
    channelTitle,
    thumbnailUrl: findSnippetThumbnail(snippet),
    videoCount:
      typeof count === 'number' && Number.isFinite(count) && count >= 0
        ? Math.trunc(count)
        : null,
  };
}

export function parseApiPlaylistItems(payload: unknown): {
  items: PlaylistItem[];
  nextPageToken: string | null;
} {
  const rawItems = recordField(payload, 'items');
  const items: PlaylistItem[] = [];

  if (Array.isArray(rawItems)) {
    for (const rawItem of rawItems) {
      const videoId = recordField(recordField(rawItem, 'contentDetails'), 'videoId');
      const snippet = recordField(rawItem, 'snippet');
      const title = nonEmptyString(recordField(snippet, 'title'));

      if (
        !isYouTubeVideoId(videoId) ||
        !title ||
        /^(private|deleted) video$/i.test(title)
      ) {
        continue;
      }

      items.push({
        videoId,
        title,
        channelTitle:
          nonEmptyString(recordField(snippet, 'videoOwnerChannelTitle')) ??
          nonEmptyString(recordField(snippet, 'channelTitle')) ??
          'YouTube',
        thumbnailUrl: thumbnailFromSnippet(snippet, videoId),
        durationSeconds: null,
        position: items.length + 1,
      });
    }
  }

  return {
    items,
    nextPageToken: nonEmptyString(recordField(payload, 'nextPageToken')),
  };
}

export function parsePlaylistPage(html: string, playlistId: string): PlaylistDetails | null {
  const data = extractInitialData(html);

  if (!isRecord(data)) {
    return null;
  }

  const metadataRenderer = firstRecord(collectByKey(data, 'playlistMetadataRenderer'));
  const primary = firstRecord(collectByKey(data, 'playlistSidebarPrimaryInfoRenderer'));
  const secondary = firstRecord(collectByKey(data, 'playlistSidebarSecondaryInfoRenderer'));
  const owner = recordField(recordField(secondary, 'videoOwner'), 'videoOwnerRenderer');

  const title =
    nonEmptyString(recordField(metadataRenderer, 'title')) ??
    nonEmptyString(textFromRuns(recordField(primary, 'title')));
  const channelTitle = nonEmptyString(textFromRuns(recordField(owner, 'title'))) ?? 'YouTube';
  const thumbnailRenderer = recordField(
    recordField(primary, 'thumbnailRenderer'),
    'playlistVideoThumbnailRenderer'
  );
  const thumbnailUrl = bestThumbnailUrl(
    recordField(recordField(thumbnailRenderer, 'thumbnail'), 'thumbnails')
  );

  if (!title) {
    return null;
  }

  const seen = new Set<string>();
  const items: PlaylistItem[] = [];

  for (const candidate of collectByKey(data, 'playlistVideoRenderer')) {
    if (!isRecord(candidate) || !isYouTubeVideoId(candidate.videoId)) {
      continue;
    }

    const videoId = candidate.videoId;
    const itemTitle = nonEmptyString(textFromRuns(candidate.title));

    if (!itemTitle || seen.has(videoId)) {
      continue;
    }

    seen.add(videoId);

    const lengthSecondsText = nonEmptyString(candidate.lengthSeconds);
    const lengthSeconds = lengthSecondsText ? Number(lengthSecondsText) : Number.NaN;
    const durationSeconds =
      Number.isFinite(lengthSeconds) && lengthSeconds >= 0
        ? Math.trunc(lengthSeconds)
        : parseClockDuration(textFromRuns(candidate.lengthText));

    items.push({
      videoId,
      title: itemTitle,
      channelTitle:
        nonEmptyString(textFromRuns(candidate.shortBylineText)) ??
        nonEmptyString(textFromRuns(candidate.longBylineText)) ??
        'YouTube',
      thumbnailUrl:
        bestThumbnailUrl(recordField(candidate.thumbnail, 'thumbnails')) ??
        youtubeThumbnailUrl(videoId),
      durationSeconds,
      position: items.length + 1,
    });

    if (items.length === MAX_PLAYLIST_ITEMS) {
      break;
    }
  }

  if (items.length < MAX_PLAYLIST_ITEMS) {
    for (const candidate of collectByKey(data, 'lockupViewModel')) {
      if (!isRecord(candidate)) {
        continue;
      }

      const video = parseLockupVideo(candidate);

      if (!video || seen.has(video.id)) {
        continue;
      }

      seen.add(video.id);
      items.push({
        videoId: video.id,
        title: video.title,
        channelTitle: video.channelTitle,
        thumbnailUrl: video.thumbnailUrl,
        durationSeconds: video.durationSeconds,
        position: items.length + 1,
      });

      if (items.length === MAX_PLAYLIST_ITEMS) {
        break;
      }
    }
  }

  const stats = recordField(primary, 'stats');
  const firstStat = Array.isArray(stats) ? stats[0] : undefined;
  const countFromStats = parseCountText(textFromRuns(firstStat));

  return {
    id: playlistId,
    title,
    channelTitle,
    thumbnailUrl: thumbnailUrl ?? items[0]?.thumbnailUrl ?? null,
    videoCount: items.length > 0 ? items.length : (countFromStats ?? 0),
    items,
  };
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
    description:
      typeof recordField(snippet, 'description') === 'string'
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
