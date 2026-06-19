const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const MAX_SEARCH_LENGTH = 200;

export function isValidYouTubeId(id: string | undefined | null): id is string {
  return typeof id === 'string' && YOUTUBE_ID_PATTERN.test(id);
}

export function normalizeSearchQuery(query: string | undefined | null): string | null {
  if (typeof query !== 'string') {
    return null;
  }

  const trimmed = query.trim();

  if (!trimmed || trimmed.length > MAX_SEARCH_LENGTH) {
    return null;
  }

  return trimmed;
}
