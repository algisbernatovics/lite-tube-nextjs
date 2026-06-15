export const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const MAX_SEARCH_QUERY_LENGTH = 100;

export function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function isYouTubeVideoId(value: unknown): value is string {
  return typeof value === 'string' && YOUTUBE_VIDEO_ID_PATTERN.test(value);
}

export function normalizeSearchQuery(value: string | null | undefined) {
  const trimmed = value?.trim();

  if (!trimmed || trimmed.length > MAX_SEARCH_QUERY_LENGTH) {
    return null;
  }

  return trimmed;
}

export function formatViewCount(value: string | undefined) {
  const count = Number(value);

  if (!Number.isFinite(count) || count < 0) {
    return '0';
  }

  return Math.trunc(count).toLocaleString();
}
