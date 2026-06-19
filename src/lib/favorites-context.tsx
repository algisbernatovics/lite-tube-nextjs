"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { VideoSnippet } from '@/lib/types';

const STORAGE_KEY = 'litetube_favorites';
const EMPTY_FAVORITES: VideoSnippet[] = [];
const subscribers = new Set<() => void>();

let favoritesSnapshot: VideoSnippet[] = EMPTY_FAVORITES;
let favoritesSnapshotText: string | null = null;

type FavoritesContextValue = {
  favorites: VideoSnippet[];
  toggleFavorite: (video: VideoSnippet) => void;
  isFavorite: (id: string) => boolean;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function readStoredFavoritesSnapshot(): VideoSnippet[] {
  if (typeof window === 'undefined') {
    return EMPTY_FAVORITES;
  }

  const saved = window.localStorage.getItem(STORAGE_KEY);

  if (saved === favoritesSnapshotText) {
    return favoritesSnapshot;
  }

  favoritesSnapshotText = saved;

  if (!saved) {
    favoritesSnapshot = EMPTY_FAVORITES;
    return favoritesSnapshot;
  }

  try {
    const parsed = JSON.parse(saved);
    favoritesSnapshot = Array.isArray(parsed)
      ? (parsed as VideoSnippet[])
      : EMPTY_FAVORITES;
  } catch {
    favoritesSnapshot = EMPTY_FAVORITES;
  }

  return favoritesSnapshot;
}

function notifySubscribers() {
  subscribers.forEach((subscriber) => subscriber());
}

function writeStoredFavorites(favorites: VideoSnippet[]) {
  favoritesSnapshot = favorites;
  favoritesSnapshotText = JSON.stringify(favorites);
  window.localStorage.setItem(STORAGE_KEY, favoritesSnapshotText);
  notifySubscribers();
}

function subscribeToStoredFavorites(subscriber: () => void) {
  subscribers.add(subscriber);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      subscriber();
    }
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    subscribers.delete(subscriber);
    window.removeEventListener('storage', handleStorage);
  };
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const favorites = useSyncExternalStore(
    subscribeToStoredFavorites,
    readStoredFavoritesSnapshot,
    () => EMPTY_FAVORITES
  );

  const toggleFavorite = useCallback(
    (video: VideoSnippet) => {
      const current = readStoredFavoritesSnapshot();
      const exists = current.some((item) => item.id === video.id);
      const next = exists
        ? current.filter((item) => item.id !== video.id)
        : [video, ...current];

      writeStoredFavorites(next);
    },
    []
  );

  const isFavorite = useCallback(
    (id: string) => favorites.some((item) => item.id === id),
    [favorites]
  );

  const value = useMemo(
    () => ({ favorites, toggleFavorite, isFavorite }),
    [favorites, toggleFavorite, isFavorite]
  );

  return (
    <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error('useFavorites must be used within FavoritesProvider');
  }

  return context;
}
