import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  formatViewCount,
  isYouTubeVideoId,
  normalizeSearchQuery,
  parseClockDuration,
  parseDurationSeconds,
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
