import { describe, expect, it } from 'vitest';
import {
  MAX_FAVORITES,
  parseFavorites,
  parseLegacyFavorites,
  serializeFavorites,
} from './storage';

const VIDEO_ID = 'dQw4w9WgXcQ';

function favorite(overrides: Record<string, unknown> = {}) {
  return {
    id: VIDEO_ID,
    title: 'Rainy Night Focus',
    channelTitle: 'JsVibes Music',
    thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
    durationSeconds: 11700,
    ...overrides,
  };
}

describe('parseFavorites', () => {
  it('round-trips valid favorites', () => {
    const items = [favorite()];
    expect(parseFavorites(serializeFavorites(items))).toEqual(items);
  });

  it('drops invalid entries', () => {
    const parsed = parseFavorites(
      JSON.stringify([
        favorite(),
        favorite({ id: 'bad' }),
        favorite({ id: 'aaaaaaaaaaa', title: '   ' }),
        favorite({ id: 'bbbbbbbbbbb', thumbnailUrl: 'http://i.ytimg.com/vi/x/hqdefault.jpg' }),
        favorite({ id: 'ccccccccccc', thumbnailUrl: 'https://example.com/thumb.jpg' }),
        favorite({ id: 'ddddddddddd', channelTitle: '' }),
        null,
      ])
    );

    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.id).toBe(VIDEO_ID);
  });

  it('deduplicates by video ID and caps the list size', () => {
    const items = Array.from({ length: MAX_FAVORITES + 5 }, (_, index) =>
      favorite({
        id: `video${String(index).padStart(6, '0')}`,
        title: `Video ${index}`,
      })
    );

    const deduped = parseFavorites(
      JSON.stringify([favorite({ title: 'First' }), favorite({ title: 'Second' })])
    );
    expect(deduped).toEqual([favorite({ title: 'First' })]);

    expect(parseFavorites(JSON.stringify(items))).toHaveLength(MAX_FAVORITES);
  });

  it('returns an empty list for missing or malformed storage', () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites('not json')).toEqual([]);
    expect(parseFavorites(JSON.stringify({ items: [] }))).toEqual([]);
  });
});

describe('parseLegacyFavorites', () => {
  it('migrates the old storage format', () => {
    const legacy = JSON.stringify([
      {
        id: VIDEO_ID,
        title: 'Legacy video',
        channelTitle: 'Legacy channel',
        thumbnail: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
      },
    ]);

    expect(parseLegacyFavorites(legacy)).toEqual([
      {
        id: VIDEO_ID,
        title: 'Legacy video',
        channelTitle: 'Legacy channel',
        thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
        durationSeconds: null,
      },
    ]);
  });

  it('drops malformed legacy entries', () => {
    expect(parseLegacyFavorites('nope')).toEqual([]);
    expect(parseLegacyFavorites(JSON.stringify([{ id: 'bad' }]))).toEqual([]);
  });
});
