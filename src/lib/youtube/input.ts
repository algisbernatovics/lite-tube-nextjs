export const MAX_SEARCH_QUERY_LENGTH = 100;

const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const ISO_DURATION_PATTERN = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/;

export function isYouTubeVideoId(value: unknown): value is string {
  return typeof value === 'string' && YOUTUBE_VIDEO_ID_PATTERN.test(value);
}

export function normalizeSearchQuery(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().replace(/\s+/g, ' ');

  if (!normalized || normalized.length > MAX_SEARCH_QUERY_LENGTH) {
    return null;
  }

  return normalized;
}

export function parseDurationSeconds(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const match = ISO_DURATION_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);
  const total = days * 86_400 + hours * 3600 + minutes * 60 + seconds;

  if (match.slice(1).every((part) => part === undefined) || !Number.isFinite(total)) {
    return null;
  }

  return total;
}

export function parseClockDuration(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const parts = value.trim().split(':');

  if (parts.length < 2 || parts.length > 3 || parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }

  const numbers = parts.map(Number);
  const seconds = numbers.at(-1) ?? 0;
  const minutes = numbers.at(-2) ?? 0;

  if (seconds >= 60 || (parts.length === 3 && minutes >= 60)) {
    return null;
  }

  const hours = parts.length === 3 ? numbers[0] : 0;

  return hours * 3600 + minutes * 60 + seconds;
}

export function formatDuration(totalSeconds: number | null | undefined): string | null {
  if (totalSeconds == null || !Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return null;
  }

  const rounded = Math.floor(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  const paddedSeconds = String(seconds).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${paddedSeconds}`;
  }

  return `${minutes}:${paddedSeconds}`;
}

export function formatViewCount(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value) || value < 0) {
    return null;
  }

  const compact = new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);

  return `${compact} views`;
}
