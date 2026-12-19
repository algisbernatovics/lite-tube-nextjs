import { isYouTubeVideoId } from '@/lib/youtube/input';
import type { FavoriteVideo } from './types';

export const FAVORITES_STORAGE_KEY = 'litetube:favorites:v1';
export const LEGACY_FAVORITES_STORAGE_KEY = 'litetube_favorites';
export const MAX_FAVORITES = 200;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isYouTubeThumbnailUrl(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'i.ytimg.com';
  } catch {
    return false;
  }
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseDuration(value: unknown): number | null | undefined {
  if (value === null) {
    return null;
  }

  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }

  return undefined;
}

function isFavoriteVideo(value: unknown): value is FavoriteVideo {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isYouTubeVideoId(value.id) &&
    nonEmptyString(value.title) &&
    nonEmptyString(value.channelTitle) &&
    isYouTubeThumbnailUrl(value.thumbnailUrl) &&
    (value.durationSeconds === null || parseDuration(value.durationSeconds) !== undefined)
  );
}

function parseArray(raw: string | null, mapItem: (item: unknown) => FavoriteVideo | null) {
  if (!raw) {
    return [];
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  const seen = new Set<string>();
  const favorites: FavoriteVideo[] = [];

  for (const item of parsed) {
    const video = mapItem(item);

    if (!video || seen.has(video.id)) {
      continue;
    }

    seen.add(video.id);
    favorites.push(video);

    if (favorites.length === MAX_FAVORITES) {
      break;
    }
  }

  return favorites;
}

export function parseFavorites(raw: string | null): FavoriteVideo[] {
  return parseArray(raw, (item) => (isFavoriteVideo(item) ? item : null));
}

export function parseLegacyFavorites(raw: string | null): FavoriteVideo[] {
  return parseArray(raw, (item) => {
    if (!isRecord(item) || !isYouTubeVideoId(item.id)) {
      return null;
    }

    if (
      !nonEmptyString(item.title) ||
      !nonEmptyString(item.channelTitle) ||
      !isYouTubeThumbnailUrl(item.thumbnail)
    ) {
      return null;
    }

    return {
      id: item.id,
      title: item.title,
      channelTitle: item.channelTitle,
      thumbnailUrl: item.thumbnail,
      durationSeconds: null,
    };
  });
}

export function serializeFavorites(favorites: FavoriteVideo[]) {
  return JSON.stringify(favorites.slice(0, MAX_FAVORITES));
}
