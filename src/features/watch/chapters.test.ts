import { describe, expect, it } from 'vitest';
import { parseChapters } from './chapters';

describe('parseChapters', () => {
  it('parses timestamped lines in minutes and hours', () => {
    const description = [
      'Summer drive mix.',
      '0:00 Intro',
      '1:23 - First song',
      '1:02:03 Long set',
      'Recorded live in 2026.',
    ].join('\n');

    expect(parseChapters(description)).toEqual([
      { seconds: 0, label: 'Intro' },
      { seconds: 83, label: 'First song' },
      { seconds: 3723, label: 'Long set' },
    ]);
  });

  it('supports parenthesized timestamps and bullet prefixes', () => {
    const description = ['- (0:00) Opening', '* 2:30 Closing'].join('\n');

    expect(parseChapters(description)).toEqual([
      { seconds: 0, label: 'Opening' },
      { seconds: 150, label: 'Closing' },
    ]);
  });

  it('sorts chapters and keeps the first label for duplicate timestamps', () => {
    const description = ['2:00 Second', '0:00 Intro', '0:00 Duplicate', '1:00 Middle'].join('\n');

    expect(parseChapters(description)).toEqual([
      { seconds: 0, label: 'Intro' },
      { seconds: 60, label: 'Middle' },
      { seconds: 120, label: 'Second' },
    ]);
  });

  it('ignores malformed timestamps and lines without labels', () => {
    const description = ['1:99 Invalid', '0:00', 'Intro at 0:30', '3:00 Valid'].join('\n');

    expect(parseChapters(description)).toEqual([]);
  });

  it('returns an empty list when fewer than two chapters exist', () => {
    expect(parseChapters('')).toEqual([]);
    expect(parseChapters('0:00 Only one')).toEqual([]);
  });
});
