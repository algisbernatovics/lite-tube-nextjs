'use client';

import { useSyncExternalStore } from 'react';
import {
  FAVORITES_STORAGE_KEY,
  LEGACY_FAVORITES_STORAGE_KEY,
  MAX_FAVORITES,
  parseFavorites,
  parseLegacyFavorites,
  serializeFavorites,
} from './storage';
import type { FavoriteVideo } from './types';

const EMPTY_FAVORITES: FavoriteVideo[] = [];
const listeners = new Set<() => void>();
let cachedFavorites: FavoriteVideo[] | null = null;
let storageListenerBound = false;

function loadFavorites(): FavoriteVideo[] {
  if (typeof window === 'undefined') {
    return EMPTY_FAVORITES;
  }

  if (cachedFavorites !== null) {
    return cachedFavorites;
  }

  try {
    const current = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    cachedFavorites =
      current !== null
        ? parseFavorites(current)
        : parseLegacyFavorites(window.localStorage.getItem(LEGACY_FAVORITES_STORAGE_KEY));
  } catch {
    cachedFavorites = EMPTY_FAVORITES;
  }

  return cachedFavorites;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function persistFavorites(next: FavoriteVideo[]) {
  cachedFavorites = next;

  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, serializeFavorites(next));
    window.localStorage.removeItem(LEGACY_FAVORITES_STORAGE_KEY);
  } catch {
    // Keep favorites in memory for the current page when storage is unavailable.
  }

  notify();
}

function handleStorage(event: StorageEvent) {
  if (
    event.key === FAVORITES_STORAGE_KEY ||
    event.key === LEGACY_FAVORITES_STORAGE_KEY ||
    event.key === null
  ) {
    cachedFavorites = null;
    notify();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (!storageListenerBound) {
    window.addEventListener('storage', handleStorage);
    storageListenerBound = true;
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && storageListenerBound) {
      window.removeEventListener('storage', handleStorage);
      storageListenerBound = false;
    }
  };
}

export function toggleFavorite(video: FavoriteVideo) {
  const current = loadFavorites();
  const exists = current.some((item) => item.id === video.id);

  if (exists) {
    persistFavorites(current.filter((item) => item.id !== video.id));
    return;
  }

  const favorite: FavoriteVideo = {
    id: video.id,
    title: video.title,
    channelTitle: video.channelTitle,
    thumbnailUrl: video.thumbnailUrl,
    durationSeconds: video.durationSeconds ?? null,
  };

  persistFavorites([favorite, ...current].slice(0, MAX_FAVORITES));
}

export function removeFavorite(videoId: string) {
  persistFavorites(loadFavorites().filter((video) => video.id !== videoId));
}

export function clearFavorites() {
  persistFavorites([]);
}

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, loadFavorites, () => EMPTY_FAVORITES);

  return { favorites, toggleFavorite, removeFavorite, clearFavorites };
}
