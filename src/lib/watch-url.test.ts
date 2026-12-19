import { describe, expect, it } from 'vitest';
import { buildWatchHref, parsePlaybackMode } from './watch-url';

describe('buildWatchHref', () => {
  it('keeps the search context in the watch URL', () => {
    expect(buildWatchHref({ videoId: 'dQw4w9WgXcQ', query: 'lofi mix' })).toBe(
      '/watch?v=dQw4w9WgXcQ&q=lofi+mix'
    );
  });

  it('prefers a playlist over a query and keeps the playback mode', () => {
    expect(
      buildWatchHref({
        videoId: 'dQw4w9WgXcQ',
        query: 'lofi mix',
        playlist: 'favorites',
        mode: 'shuffle',
      })
    ).toBe('/watch?v=dQw4w9WgXcQ&list=favorites&mode=shuffle');
  });

  it('omits the default none mode', () => {
    expect(
      buildWatchHref({
        videoId: 'dQw4w9WgXcQ',
        playlist: 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-',
        mode: 'none',
      })
    ).toBe('/watch?v=dQw4w9WgXcQ&list=PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-');
  });
});

describe('parsePlaybackMode', () => {
  it('accepts repeat and shuffle and defaults to none', () => {
    expect(parsePlaybackMode('repeat')).toBe('repeat');
    expect(parsePlaybackMode('shuffle')).toBe('shuffle');
    expect(parsePlaybackMode('none')).toBe('none');
    expect(parsePlaybackMode('other')).toBe('none');
    expect(parsePlaybackMode(null)).toBe('none');
  });
});
