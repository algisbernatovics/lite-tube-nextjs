// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { FAVORITES_STORAGE_KEY, LEGACY_FAVORITES_STORAGE_KEY } from './storage';

const first = {
  id: 'vidTrend001',
  title: 'Midnight Drive Mix',
  channelTitle: 'Revive Music',
  thumbnailUrl: 'https://i.ytimg.com/vi/vidTrend001/hqdefault.jpg',
  durationSeconds: 3723,
};

const second = {
  id: 'vidLofi0001',
  title: 'Late Night Vinyl Sessions',
  channelTitle: 'Music Hunter',
  thumbnailUrl: 'https://i.ytimg.com/vi/vidLofi0001/hqdefault.jpg',
  durationSeconds: 4328,
};

async function loadStore() {
  vi.resetModules();
  const rtl = await import('@testing-library/react');
  const store = await import('./store');
  return { ...rtl, ...store };
}

afterEach(() => {
  window.localStorage.clear();
});

describe('favorites store', () => {
  it('toggles, removes, and clears favorites with persistence', async () => {
    const { renderHook, act, useFavorites } = await loadStore();
    const { result, unmount } = renderHook(() => useFavorites());

    expect(result.current.favorites).toEqual([]);

    act(() => result.current.toggleFavorite(first));
    expect(result.current.favorites).toEqual([first]);
    expect(JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]')).toEqual([
      first,
    ]);

    act(() => result.current.toggleFavorite(second));
    expect(result.current.favorites.map((video) => video.id)).toEqual([
      second.id,
      first.id,
    ]);

    act(() => result.current.toggleFavorite(first));
    expect(result.current.favorites.map((video) => video.id)).toEqual([second.id]);

    act(() => result.current.removeFavorite(second.id));
    expect(result.current.favorites).toEqual([]);

    act(() => result.current.toggleFavorite(first));
    act(() => result.current.clearFavorites());
    expect(result.current.favorites).toEqual([]);

    unmount();
  });

  it('loads legacy favorites and removes the old key on the next mutation', async () => {
    window.localStorage.setItem(
      LEGACY_FAVORITES_STORAGE_KEY,
      JSON.stringify([
        {
          id: first.id,
          title: first.title,
          channelTitle: first.channelTitle,
          thumbnail: first.thumbnailUrl,
        },
      ])
    );

    const { renderHook, act, useFavorites } = await loadStore();
    const { result, unmount } = renderHook(() => useFavorites());

    expect(result.current.favorites).toEqual([{ ...first, durationSeconds: null }]);

    act(() => result.current.toggleFavorite(second));
    expect(window.localStorage.getItem(LEGACY_FAVORITES_STORAGE_KEY)).toBeNull();
    expect(JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]')).toHaveLength(2);

    unmount();
  });

  it('refreshes when another tab updates storage', async () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([first]));

    const { renderHook, act, useFavorites } = await loadStore();
    const { result, unmount } = renderHook(() => useFavorites());

    expect(result.current.favorites.map((video) => video.id)).toEqual([first.id]);

    act(() => {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([second]));
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: FAVORITES_STORAGE_KEY,
          newValue: JSON.stringify([second]),
        })
      );
    });

    expect(result.current.favorites).toEqual([second]);
    unmount();
  });

  it('ignores malformed storage data', async () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, '{broken');

    const { renderHook, useFavorites } = await loadStore();
    const { result, unmount } = renderHook(() => useFavorites());

    expect(result.current.favorites).toEqual([]);
    unmount();
  });
});
