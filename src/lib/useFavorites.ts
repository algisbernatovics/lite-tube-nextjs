"use client";

import { useState, useEffect } from 'react';

export interface VideoSnippet {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<VideoSnippet[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('litetube_favorites');
    if (saved) {
      try {
        setFavorites(JSON.parse(saved));
      } catch (e) {}
    }
    setLoaded(true);
  }, []);

  const saveFavorites = (newFavs: VideoSnippet[]) => {
    setFavorites(newFavs);
    localStorage.setItem('litetube_favorites', JSON.stringify(newFavs));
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

  return { favorites, toggleFavorite, isFavorite, loaded };
}
