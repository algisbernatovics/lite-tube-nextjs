import { describe, expect, it } from 'vitest';
import { buildWatchHref } from '@/lib/watch-url';
import { getNextVideoId } from './queue';

describe('getNextVideoId', () => {
  it('returns the next item in the queue', () => {
    expect(getNextVideoId('b', ['a', 'b', 'c'])).toBe('c');
  });

  it('returns null at the end of the queue', () => {
    expect(getNextVideoId('c', ['a', 'b', 'c'])).toBeNull();
  });

  it('starts at the first different item when the current video is not in the queue', () => {
    expect(getNextVideoId('x', ['a', 'b'])).toBe('a');
    expect(getNextVideoId('a', ['a'])).toBeNull();
  });

  it('returns null for an empty queue', () => {
    expect(getNextVideoId('a', [])).toBeNull();
  });
});

describe('buildWatchHref', () => {
  it('keeps the search context in the watch URL', () => {
    expect(buildWatchHref({ videoId: 'dQw4w9WgXcQ', query: 'lofi mix' })).toBe(
      '/watch?v=dQw4w9WgXcQ&q=lofi+mix'
    );
  });

  it('prefers the favorites playlist over a query', () => {
    expect(
      buildWatchHref({ videoId: 'dQw4w9WgXcQ', query: 'lofi mix', playlist: 'favorites' })
    ).toBe('/watch?v=dQw4w9WgXcQ&list=favorites');
  });
});
