import { parseClockDuration } from '@/lib/youtube/input';

export interface Chapter {
  seconds: number;
  label: string;
}

const CHAPTER_LINE_PATTERN =
  /^[-*•]?\s*\(?(\d{1,2}:\d{2}(?::\d{2})?)\)?\s*(?:[-–—:|]\s*)?(.+?)\s*$/;

export function parseChapters(description: string): Chapter[] {
  const chapters: Chapter[] = [];

  for (const line of description.split(/\r?\n/)) {
    const match = CHAPTER_LINE_PATTERN.exec(line.trim());

    if (!match) {
      continue;
    }

    const seconds = parseClockDuration(match[1]);
    const label = match[2]?.trim();

    if (seconds == null || !label) {
      continue;
    }

    chapters.push({ seconds, label });
  }

  const uniqueByStart = new Map<number, Chapter>();

  for (const chapter of chapters) {
    if (!uniqueByStart.has(chapter.seconds)) {
      uniqueByStart.set(chapter.seconds, chapter);
    }
  }

  const sorted = [...uniqueByStart.values()].sort((a, b) => a.seconds - b.seconds);

  return sorted.length >= 2 ? sorted : [];
}
