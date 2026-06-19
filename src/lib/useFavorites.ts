"use client";

import { useState } from 'react';
import { isYouTubeVideoId } from '@/lib/youtube-input';

export interface VideoSnippet {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
}

function isYouTubeThumbnailUrl(value: unknown) {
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

function isVideoSnippet(value: unknown): value is VideoSnippet {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    isYouTubeVideoId(record.id) &&
    typeof record.title === 'string' &&
    record.title.trim().length > 0 &&
    isYouTubeThumbnailUrl(record.thumbnail) &&
    typeof record.channelTitle === 'string' &&
    record.channelTitle.trim().length > 0
  );
}

function parseFavorites(value: string | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);

    return Array.isArray(parsed) ? parsed.filter(isVideoSnippet) : [];
  } catch {
    return [];
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<VideoSnippet[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    return parseFavorites(window.localStorage.getItem('litetube_favorites'));
  });

  const saveFavorites = (newFavs: VideoSnippet[]) => {
    setFavorites(newFavs);

    try {
      window.localStorage.setItem('litetube_favorites', JSON.stringify(newFavs));
    } catch {
      // Storage can fail in private browsing or quota-constrained environments.
    }
  };

  const toggleFavorite = (video: VideoSnippet) => {
    if (!isVideoSnippet(video)) {
      return;
    }

    if (favorites.find(f => f.id === video.id)) {
      saveFavorites(favorites.filter(f => f.id !== video.id));
    } else {
      saveFavorites([video, ...favorites]);
    }
  };

  const isFavorite = (id: string) => {
    return !!favorites.find(f => f.id === id);
  };

  return { favorites, toggleFavorite, isFavorite };
}
