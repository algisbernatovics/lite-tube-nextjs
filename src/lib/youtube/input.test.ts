import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  formatViewCount,
  getSingleParam,
  isYouTubePlaylistId,
  isYouTubeVideoId,
  normalizeSearchQuery,
  parseClockDuration,
  parseDurationSeconds,
  parseYouTubeInput,
} from './input';

describe('isYouTubeVideoId', () => {
  it('accepts 11-character YouTube IDs', () => {
    expect(isYouTubeVideoId('dQw4w9WgXcQ')).toBe(true);
    expect(isYouTubeVideoId('abc_DEF-123')).toBe(true);
  });

  it('rejects malformed IDs', () => {
    expect(isYouTubeVideoId('short')).toBe(false);
    expect(isYouTubeVideoId('dQw4w9WgXcQ!')).toBe(false);
    expect(isYouTubeVideoId(null)).toBe(false);
  });
});

describe('getSingleParam', () => {
  it('normalizes arrays and undefined values', () => {
    expect(getSingleParam('one')).toBe('one');
    expect(getSingleParam(['first', 'second'])).toBe('first');
    expect(getSingleParam(undefined)).toBeUndefined();
  });
});

describe('isYouTubePlaylistId', () => {
  it('accepts playlist IDs but not the favorites sentinel', () => {
    expect(isYouTubePlaylistId('PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-')).toBe(true);
    expect(isYouTubePlaylistId('PLtest0000000001')).toBe(true);
    expect(isYouTubePlaylistId('favorites')).toBe(false);
    expect(isYouTubePlaylistId('bad id')).toBe(false);
  });
});

describe('parseYouTubeInput', () => {
  it('extracts playlist URLs', () => {
    expect(parseYouTubeInput('https://www.youtube.com/playlist?list=PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-')).toEqual({
      kind: 'playlist',
      playlistId: 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-',
    });
    expect(parseYouTubeInput('https://music.youtube.com/playlist?list=PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-')).toEqual({
      kind: 'playlist',
      playlistId: 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-',
    });
  });

  it('extracts watch and short links with optional playlist context', () => {
    expect(
      parseYouTubeInput(
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-'
      )
    ).toEqual({
      kind: 'video',
      videoId: 'dQw4w9WgXcQ',
      playlistId: 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-',
    });
    expect(
      parseYouTubeInput('https://youtu.be/dQw4w9WgXcQ?list=PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-')
    ).toEqual({
      kind: 'video',
      videoId: 'dQw4w9WgXcQ',
      playlistId: 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-',
    });
    expect(parseYouTubeInput('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
      kind: 'video',
      videoId: 'dQw4w9WgXcQ',
    });
  });

  it('ignores ordinary queries and non-YouTube URLs', () => {
    expect(parseYouTubeInput('lofi beats')).toBeNull();
    expect(parseYouTubeInput('https://example.com/playlist?list=PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-')).toBeNull();
    expect(parseYouTubeInput('https://www.youtube.com/playlist')).toBeNull();
  });
});

describe('normalizeSearchQuery', () => {
  it('trims and collapses whitespace', () => {
    expect(normalizeSearchQuery('  lofi   study beats  ')).toBe('lofi study beats');
  });

  it('rejects empty and overlong queries', () => {
    expect(normalizeSearchQuery('   ')).toBeNull();
    expect(normalizeSearchQuery('a'.repeat(101))).toBeNull();
    expect(normalizeSearchQuery(undefined)).toBeNull();
  });
});

describe('parseDurationSeconds', () => {
  it('parses ISO 8601 video durations', () => {
    expect(parseDurationSeconds('PT45S')).toBe(45);
    expect(parseDurationSeconds('PT2M')).toBe(120);
    expect(parseDurationSeconds('PT1H2M3S')).toBe(3723);
    expect(parseDurationSeconds('P1DT2H')).toBe(93600);
  });

  it('rejects malformed durations', () => {
    expect(parseDurationSeconds('')).toBeNull();
    expect(parseDurationSeconds('PT')).toBeNull();
    expect(parseDurationSeconds('1H2M')).toBeNull();
  });
});

describe('parseClockDuration', () => {
  it('parses minutes and hours', () => {
    expect(parseClockDuration('48:15')).toBe(2895);
    expect(parseClockDuration('2:29:42')).toBe(8982);
  });

  it('rejects malformed clocks', () => {
    expect(parseClockDuration('12:99')).toBeNull();
    expect(parseClockDuration('soon')).toBeNull();
    expect(parseClockDuration('1:2:3:4')).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats durations with and without hours', () => {
    expect(formatDuration(8982)).toBe('2:29:42');
    expect(formatDuration(2895)).toBe('48:15');
    expect(formatDuration(59)).toBe('0:59');
  });

  it('returns null for missing values', () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(-1)).toBeNull();
  });
});

describe('formatViewCount', () => {
  it('formats compact view counts', () => {
    expect(formatViewCount(69_600_000)).toBe('69.6M views');
    expect(formatViewCount(1_234)).toBe('1.2K views');
    expect(formatViewCount(0)).toBe('0 views');
  });

  it('returns null for missing values', () => {
    expect(formatViewCount(null)).toBeNull();
  });
});
