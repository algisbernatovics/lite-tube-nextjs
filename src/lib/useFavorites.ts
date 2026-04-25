"use client";

import { useState } from 'react';

export interface VideoSnippet {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<VideoSnippet[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    const saved = window.localStorage.getItem('litetube_favorites');

    if (saved) {
      try {
        return JSON.parse(saved) as VideoSnippet[];
      } catch {}
    }

    return [];
  });

  const saveFavorites = (newFavs: VideoSnippet[]) => {
    setFavorites(newFavs);
    window.localStorage.setItem('litetube_favorites', JSON.stringify(newFavs));
  };

  const toggleFavorite = (video: VideoSnippet) => {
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
